import { Injectable, Inject, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  F24PendingResponseDto,
  F24PendingItemDto,
  F24PendingMonthDto,
  GetF24PendingQueryDto,
  GenerateF24Dto,
  F24ResponseDto,
  ListF24QueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { STORAGE_SERVICE, StorageService } from '../documents/storage/storage.service';
import { resolveCodiceTributo, CODICI_TRIBUTO } from './withholding-codes';
import { computeDueDate } from './f24.helpers';
import { F24_INCLUDE, mapF24ToResponse } from './f24.mappers';
import { F24PdfService } from './f24.pdf.service';
import { finalizeF24, F24BuildingContext } from './f24.archive';

const CENT = 0.005;
const DEFAULT_THRESHOLD_EUR = '250';

interface PendingDebt {
  id: string;
  supplierId: string | null;
  amount: number;
  ritenutaType: number;
  paymentDate: Date;
  codiceTributo: string;
  invoiceNumber: string;
  supplierName: string;
}

interface AggregatedLine {
  codiceTributo: string;
  referenceMonth: number;
  referenceYear: number;
  amount: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function toPendingItem(debt: PendingDebt): F24PendingItemDto {
  return {
    debtId: debt.id,
    invoiceNumber: debt.invoiceNumber,
    supplierId: debt.supplierId ?? undefined,
    supplierName: debt.supplierName,
    amount: debt.amount,
    ritenutaType: debt.ritenutaType,
    codiceTributo: debt.codiceTributo,
    paymentDate: debt.paymentDate.toISOString().slice(0, 10),
  };
}

function groupByMonth(debts: PendingDebt[]): F24PendingMonthDto[] {
  const months = new Map<string, F24PendingMonthDto>();
  for (const debt of debts) {
    const month = debt.paymentDate.getUTCMonth() + 1;
    const year = debt.paymentDate.getUTCFullYear();
    const key = `${String(year)}-${String(month)}`;
    const group = months.get(key) ?? { month, year, total: 0, items: [] };
    group.items.push(toPendingItem(debt));
    group.total = round2(group.total + debt.amount);
    months.set(key, group);
  }
  return [...months.values()].sort((a, b) => a.year - b.year || a.month - b.month);
}

function aggregateLines(debts: PendingDebt[]): AggregatedLine[] {
  const lines = new Map<string, AggregatedLine>();
  for (const debt of debts) {
    const referenceMonth = debt.paymentDate.getUTCMonth() + 1;
    const referenceYear = debt.paymentDate.getUTCFullYear();
    const key = `${debt.codiceTributo}|${String(referenceYear)}|${String(referenceMonth)}`;
    const line = lines.get(key) ?? { codiceTributo: debt.codiceTributo, referenceMonth, referenceYear, amount: 0 };
    line.amount = round2(line.amount + debt.amount);
    lines.set(key, line);
  }
  return [...lines.values()];
}

@Injectable()
export class F24Service {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly pdf: F24PdfService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  threshold(): number {
    return Number(this.config.get<string>('F24_WITHHOLDING_THRESHOLD_EUR') ?? DEFAULT_THRESHOLD_EUR);
  }

  async getPending(studioId: string, query: GetF24PendingQueryDto): Promise<F24PendingResponseDto> {
    await this.assertBuildingInStudio(query.buildingId, studioId);
    const debts = await this.loadPendingDebts(query.buildingId);
    const totalPending = round2(debts.reduce((sum, debt) => sum + debt.amount, 0));
    const threshold = this.threshold();
    const thresholdReached = totalPending >= threshold - CENT;
    const latest = debts[debts.length - 1];
    return {
      buildingId: query.buildingId,
      threshold,
      totalPending,
      thresholdReached,
      nextDueDate: latest ? computeDueDate(latest.paymentDate, thresholdReached).toISOString().slice(0, 10) : undefined,
      months: groupByMonth(debts),
    };
  }

  // Aggregates the pending withholdings of the building into a new F24, one
  // line per codice tributo and reference month, linking the source debts,
  // then renders and archives the pdf and the telematic tracciato.
  async generate(studioId: string, userId: string, dto: GenerateF24Dto): Promise<F24ResponseDto> {
    const building = await this.resolveBuilding(dto.buildingId, studioId);
    const excluded = new Set(dto.excludeSupplierIds ?? []);
    const debts = (await this.loadPendingDebts(dto.buildingId)).filter((debt) => !excluded.has(debt.supplierId ?? ''));
    if (debts.length === 0) {
      throw new BadRequestException('NO_PENDING_WITHHOLDINGS');
    }
    const total = round2(debts.reduce((sum, debt) => sum + debt.amount, 0));
    const thresholdReached = total >= this.threshold() - CENT;
    const latest = debts[debts.length - 1] as PendingDebt;
    const created = await this.prisma.client.$transaction(async (tx) => {
      const f24 = await tx.f24Model.create({
        data: {
          buildingId: dto.buildingId,
          dueDate: computeDueDate(latest.paymentDate, thresholdReached),
          totalAmount: total,
          lines: { create: aggregateLines(debts) },
        },
      });
      await tx.withholdingDebt.updateMany({
        where: { id: { in: debts.map((debt) => debt.id) } },
        data: { f24Id: f24.id },
      });
      return f24;
    });
    const finalized = await finalizeF24(
      { prisma: this.prisma, storage: this.storage, pdf: this.pdf },
      created.id,
      building,
      userId,
    );
    return mapF24ToResponse(finalized);
  }

  async getTracciato(id: string, studioId: string): Promise<{ content: string; fileName: string }> {
    const f24 = await this.resolve(id, studioId);
    if (!f24.tracciato) {
      throw new NotFoundException('TRACCIATO_NOT_AVAILABLE');
    }
    return {
      content: f24.tracciato,
      fileName: `f24-${f24.dueDate.toISOString().slice(0, 10)}.f24`,
    };
  }

  async list(studioId: string, query: ListF24QueryDto): Promise<PaginatedResponseDto<F24ResponseDto>> {
    const where = {
      building: { studioId },
      ...(query.buildingId && { buildingId: query.buildingId }),
      ...(query.state && { state: query.state }),
    };
    const [items, total] = await Promise.all([
      this.prisma.client.f24Model.findMany({
        where,
        include: F24_INCLUDE,
        ...paginateQuery(query),
        orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.client.f24Model.count({ where }),
    ]);
    return {
      data: items.map(mapF24ToResponse),
      meta: buildPaginationMeta(total, query),
    } as PaginatedResponseDto<F24ResponseDto>;
  }

  async get(id: string, studioId: string): Promise<F24ResponseDto> {
    return mapF24ToResponse(await this.resolve(id, studioId));
  }

  // Deleting an F24 releases its withholding debts back to the pending queue.
  async delete(id: string, studioId: string): Promise<void> {
    const f24 = await this.resolve(id, studioId);
    if (f24.state !== 'to_download') {
      throw new ConflictException('F24_NOT_DELETABLE');
    }
    await this.prisma.client.$transaction(async (tx) => {
      await tx.withholdingDebt.updateMany({ where: { f24Id: id }, data: { f24Id: null } });
      await tx.f24Model.delete({ where: { id } });
    });
  }

  private async loadPendingDebts(buildingId: string): Promise<PendingDebt[]> {
    const debts = await this.prisma.client.withholdingDebt.findMany({
      where: { buildingId, f24Id: null },
      include: {
        invoice: { select: { number: true } },
        supplier: { select: { company: true, codiceFiscale: true } },
      },
      orderBy: { paymentDate: 'asc' },
    });
    // Untyped withholdings (rare fallback rows) default to the appalto/IRES code.
    return debts.map((debt) => ({
      id: debt.id,
      supplierId: debt.supplierId,
      amount: Number(debt.amount),
      ritenutaType: debt.ritenutaType,
      paymentDate: debt.paymentDate,
      codiceTributo:
        resolveCodiceTributo(debt.ritenutaType, debt.supplier?.codiceFiscale) ?? CODICI_TRIBUTO.ritenuta4Ires,
      invoiceNumber: debt.invoice.number,
      supplierName: debt.supplier?.company ?? '',
    }));
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    await this.resolveBuilding(buildingId, studioId);
  }

  private async resolveBuilding(buildingId: string, studioId: string): Promise<F24BuildingContext> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      include: { studio: { select: { name: true } } },
    });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
    return building;
  }

  private async resolve(
    id: string,
    studioId: string,
  ): Promise<Parameters<typeof mapF24ToResponse>[0] & { state: string }> {
    const f24 = await this.prisma.client.f24Model.findUnique({
      where: { id },
      include: { ...F24_INCLUDE, building: { select: { name: true, studioId: true } } },
    });
    if (!f24 || f24.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return f24;
  }
}
