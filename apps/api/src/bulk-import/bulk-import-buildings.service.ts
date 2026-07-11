import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { BulkImportBuildingItemDto, BulkImportResponseDto, BulkImportRowErrorDto } from '@civicozero/shared';

const HEATING_VALUES = ['centralizzato', 'autonomo'] as const;

const TEMPLATE_HEADERS = [
  'name',
  'address',
  'city',
  'cap',
  'province',
  'country',
  'cf',
  'iban',
  'floors',
  'unitsCount',
  'elevator',
  'heating',
  'yearBuilt',
];

const TEMPLATE_EXAMPLE = [
  'Condominio Aurora',
  'Via Roma 15',
  'Milano',
  '20100',
  'MI',
  'IT',
  '',
  '',
  5,
  20,
  true,
  'centralizzato',
  1985,
];

@Injectable()
export class BulkImportBuildingsService {
  constructor(private readonly prisma: PrismaService) {}

  generateTemplate(): Buffer {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, TEMPLATE_EXAMPLE]);
    XLSX.utils.book_append_sheet(wb, ws, 'Immobili');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  }

  async bulkCreate(studioId: string, items: BulkImportBuildingItemDto[]): Promise<BulkImportResponseDto> {
    if (items.length === 0) {
      throw new BadRequestException({ code: 'EMPTY_ITEMS', message: 'Nessun immobile da importare' });
    }
    if (items.length > 200) {
      throw new BadRequestException({ code: 'TOO_MANY_ITEMS', message: 'Massimo 200 immobili per import' });
    }
    await this.assertWithinPlanLimit(studioId, items.length);
    const { valid, errors } = this.validateItems(items);
    if (errors.length > 0) {
      return { created: 0, errors };
    }
    const data = valid.map(({ item }) => this.toPrismaCreate(item, studioId));
    const result = await this.prisma.client.building.createMany({ data, skipDuplicates: true });
    return { created: result.count, errors: [] };
  }

  private async assertWithinPlanLimit(studioId: string, addCount: number): Promise<void> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      include: { plan: { select: { maxBuildings: true } } },
    });
    if (!studio) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const currentCount = await this.prisma.client.building.count({ where: { studioId, isActive: true } });
    if (currentCount + addCount > studio.plan.maxBuildings) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT_REACHED',
        message: `Limite piano: ${String(studio.plan.maxBuildings)} immobili. Attuali: ${String(currentCount)}, da importare: ${String(addCount)}.`,
      });
    }
  }

  private validateItems(items: BulkImportBuildingItemDto[]): {
    valid: { index: number; item: BulkImportBuildingItemDto }[];
    errors: BulkImportRowErrorDto[];
  } {
    const valid: { index: number; item: BulkImportBuildingItemDto }[] = [];
    const errors: BulkImportRowErrorDto[] = [];
    items.forEach((item, idx) => {
      const err = validateBuilding(item, idx);
      if (err) {
        errors.push(err);
      } else {
        valid.push({ index: idx, item });
      }
    });
    return { valid, errors };
  }

  private toPrismaCreate(item: BulkImportBuildingItemDto, studioId: string): Prisma.BuildingCreateManyInput {
    return {
      name: item.name.trim(),
      address: item.address.trim(),
      city: item.city.trim(),
      cap: item.cap.trim(),
      province: item.province?.trim() || null,
      country: item.country?.trim() || 'IT',
      cf: item.cf?.trim() || null,
      iban: item.iban?.trim() || null,
      floors: item.floors,
      unitsCount: item.unitsCount,
      elevator: item.elevator,
      heating: item.heating,
      yearBuilt: item.yearBuilt ?? null,
      studioId,
    };
  }
}

type RuleResult = { code: string; message: string } | null;
type ValidationRule = (item: BulkImportBuildingItemDto) => RuleResult;

const checkName: ValidationRule = (i): RuleResult =>
  !i.name || i.name.trim().length < 2 ? { code: 'INVALID_NAME', message: 'Nome obbligatorio (min 2 caratteri)' } : null;

const checkAddress: ValidationRule = (i): RuleResult =>
  !i.address || i.address.trim().length < 2 ? { code: 'INVALID_ADDRESS', message: 'Indirizzo obbligatorio' } : null;

const checkCity: ValidationRule = (i): RuleResult =>
  !i.city || i.city.trim().length < 2 ? { code: 'INVALID_CITY', message: 'Citta obbligatoria' } : null;

const checkCap: ValidationRule = (i): RuleResult =>
  !i.cap || !/^\d{5}$/.test(i.cap.trim()) ? { code: 'INVALID_CAP', message: 'CAP non valido (5 cifre)' } : null;

const checkFloors: ValidationRule = (i): RuleResult =>
  !Number.isFinite(i.floors) || i.floors < 1 || i.floors > 100
    ? { code: 'INVALID_FLOORS', message: 'Numero piani non valido (1-100)' }
    : null;

const checkUnits: ValidationRule = (i): RuleResult =>
  !Number.isFinite(i.unitsCount) || i.unitsCount < 1
    ? { code: 'INVALID_UNITS', message: 'Numero unita non valido (min 1)' }
    : null;

const checkElevator: ValidationRule = (i): RuleResult =>
  typeof i.elevator !== 'boolean' ? { code: 'INVALID_ELEVATOR', message: 'Ascensore deve essere true/false' } : null;

const checkHeating: ValidationRule = (i): RuleResult =>
  !(HEATING_VALUES as readonly string[]).includes(i.heating)
    ? { code: 'INVALID_HEATING', message: `Riscaldamento non valido (${HEATING_VALUES.join(', ')})` }
    : null;

const RULES: ValidationRule[] = [
  checkName,
  checkAddress,
  checkCity,
  checkCap,
  checkFloors,
  checkUnits,
  checkElevator,
  checkHeating,
];

function validateBuilding(item: BulkImportBuildingItemDto, index: number): BulkImportRowErrorDto | null {
  for (const rule of RULES) {
    const err = rule(item);
    if (err) {
      return { index, ...err };
    }
  }
  return null;
}
