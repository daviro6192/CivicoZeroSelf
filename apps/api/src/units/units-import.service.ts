import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { UnitsImportResponseDto, UnitsImportRowErrorDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { recomputeRevisoreObbligatorio } from '../buildings/revisore.helpers';
import { parseUnitsFile, ImportFile, RawUnitRow } from './units-import.parser';
import { validateUnitRow, ParsedUnitData } from './units-import.validation';

interface CollectResult {
  toCreate: ParsedUnitData[];
  errors: UnitsImportRowErrorDto[];
}

function numberError(row: number, message: string): UnitsImportRowErrorDto {
  return { row, field: 'numero', message };
}

// validate every parsed row, dropping rows with invalid data or a number that clashes
// with another row in the same file or a unit already present in the building.
function collectRows(rows: RawUnitRow[], existingNumbers: Set<string>): CollectResult {
  const toCreate: ParsedUnitData[] = [];
  const errors: UnitsImportRowErrorDto[] = [];
  const seen = new Set<string>();
  for (const raw of rows) {
    const { data, error } = validateUnitRow(raw);
    if (error || !data) {
      if (error) {
        errors.push(error);
      }
      continue;
    }
    if (seen.has(data.number)) {
      errors.push(numberError(raw.row, `numero unita ${data.number} duplicato nel file`));
    } else if (existingNumbers.has(data.number)) {
      errors.push(numberError(raw.row, `numero unita ${data.number} gia presente nell'immobile`));
    } else {
      seen.add(data.number);
      toCreate.push(data);
    }
  }
  return { toCreate, errors };
}

@Injectable()
export class UnitsImportService {
  constructor(private readonly prisma: PrismaService) {}

  async importFromFile(buildingId: string, studioId: string, file: ImportFile): Promise<UnitsImportResponseDto> {
    await this.verifyBuildingOwnership(buildingId, studioId);
    const parsed = parseUnitsFile(file);
    if (!parsed.recognizedFields.includes('number')) {
      throw new BadRequestException({ code: 'MISSING_COLUMNS', message: 'Colonna numero non trovata nel file' });
    }
    if (parsed.rows.length === 0) {
      throw new BadRequestException({ code: 'EMPTY_FILE', message: 'Nessuna riga da importare' });
    }
    const existingNumbers = await this.fetchExistingNumbers(buildingId);
    const { toCreate, errors } = collectRows(parsed.rows, existingNumbers);
    const created = await this.persist(buildingId, toCreate);
    if (created > 0) {
      await recomputeRevisoreObbligatorio(this.prisma, buildingId);
    }
    return { created, skipped: errors.length, errors };
  }

  private async verifyBuildingOwnership(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private async fetchExistingNumbers(buildingId: string): Promise<Set<string>> {
    const units = await this.prisma.client.unit.findMany({ where: { buildingId }, select: { number: true } });
    return new Set(units.map((u) => u.number));
  }

  private async persist(buildingId: string, toCreate: ParsedUnitData[]): Promise<number> {
    if (toCreate.length === 0) {
      return 0;
    }
    const data: Prisma.UnitCreateManyInput[] = toCreate.map((unit) => ({ buildingId, ...unit }));
    const result = await this.prisma.client.unit.createMany({ data, skipDuplicates: true });
    return result.count;
  }
}
