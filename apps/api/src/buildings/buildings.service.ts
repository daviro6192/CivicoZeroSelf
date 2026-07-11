import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import {
  CreateBuildingDto,
  UpdateBuildingDto,
  ListBuildingsQueryDto,
  BuildingResponseDto,
  BudgetComparisonResponseDto,
  BudgetComparisonLineDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { BuildingRecord, mapToResponse, buildBuildingUpdateData } from './buildings.mappers';
import { REVISORE_UNITS_THRESHOLD } from './revisore.helpers';

interface BalanceSheetLineRecord {
  category: string;
  amount: unknown;
  supplierId?: string | null;
  supplier?: { id: string; company: string } | null;
}

interface BalanceSheetRecord {
  type: string;
  total: unknown;
  lines: BalanceSheetLineRecord[];
}

function aggregateByCategory(lines: BalanceSheetLineRecord[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const l of lines) {
    map.set(l.category, (map.get(l.category) ?? 0) + Number(l.amount));
  }
  return map;
}

function collectSuppliersByCategory(lines: BalanceSheetLineRecord[]): Map<string, { id: string; name: string }[]> {
  const map = new Map<string, Map<string, string>>();
  for (const l of lines) {
    if (!l.supplier) {
      continue;
    }
    const inner = map.get(l.category) ?? new Map<string, string>();
    inner.set(l.supplier.id, l.supplier.company);
    map.set(l.category, inner);
  }
  const out = new Map<string, { id: string; name: string }[]>();
  for (const [category, inner] of map) {
    out.set(
      category,
      Array.from(inner.entries())
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    );
  }
  return out;
}

@Injectable()
export class BuildingsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    studioId: string,
    query: ListBuildingsQueryDto,
    userId?: string,
    restrictBuildingId?: string,
  ): Promise<PaginatedResponseDto<BuildingResponseDto>> {
    const where = this.buildListWhere(studioId, query);
    if (restrictBuildingId) {
      where.id = restrictBuildingId;
    }
    const [items, total] = await Promise.all([
      this.prisma.client.building.findMany({ where, ...paginateQuery(query) }),
      this.prisma.client.building.count({ where }),
    ]);
    const counts = userId
      ? await this.notificationCountsFor(
          userId,
          items.map((b) => b.id),
        )
      : new Map<string, number>();
    const unitCounts = await this.actualUnitCountsFor(items.map((b) => b.id));
    const data = items.map((b) => {
      const response = mapToResponse(b);
      response.notificationCount = counts.get(b.id) ?? 0;
      response.actualUnitsCount = unitCounts.get(b.id) ?? 0;
      return response;
    });
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<BuildingResponseDto>;
  }

  private async actualUnitCountsFor(buildingIds: string[]): Promise<Map<string, number>> {
    if (buildingIds.length === 0) {
      return new Map();
    }
    const grouped = await this.prisma.client.unit.groupBy({
      by: ['buildingId'],
      where: { buildingId: { in: buildingIds } },
      _count: { _all: true },
    });
    return new Map(grouped.map((g) => [g.buildingId, g._count._all]));
  }

  async markBuildingViewed(userId: string, buildingId: string, studioId: string): Promise<void> {
    await this.resolveBuilding(buildingId, studioId);
    await this.prisma.client.entityViewState.upsert({
      where: { userId_entityType_entityId: { userId, entityType: 'building', entityId: buildingId } },
      create: { userId, entityType: 'building', entityId: buildingId, lastViewedAt: new Date() },
      update: { lastViewedAt: new Date() },
    });
  }

  private async notificationCountsFor(userId: string, buildingIds: string[]): Promise<Map<string, number>> {
    if (buildingIds.length === 0) {
      return new Map();
    }

    const viewStates = await this.prisma.client.entityViewState.findMany({
      where: { userId, entityType: 'building', entityId: { in: buildingIds } },
      select: { entityId: true, lastViewedAt: true },
    });
    const viewMap = new Map(viewStates.map((v) => [v.entityId, v.lastViewedAt]));

    const counts = await Promise.all(
      buildingIds.map(async (buildingId) => {
        const since = viewMap.get(buildingId);
        const baseWhere: { buildingId: string; createdAt?: { gt: Date } } = since
          ? { buildingId, createdAt: { gt: since } }
          : { buildingId };
        const [rates, tickets, maint] = await Promise.all([
          this.prisma.client.rate.count({ where: baseWhere }),
          this.prisma.client.ticket.count({ where: baseWhere }),
          this.prisma.client.maintenance.count({ where: baseWhere }),
        ]);
        return [buildingId, rates + tickets + maint] as const;
      }),
    );

    return new Map(counts);
  }

  async get(id: string, studioId: string): Promise<BuildingResponseDto> {
    const building = await this.resolveBuilding(id, studioId);
    const response = mapToResponse(building);
    const unitCounts = await this.actualUnitCountsFor([id]);
    response.actualUnitsCount = unitCounts.get(id) ?? 0;
    return response;
  }

  async create(studioId: string, dto: CreateBuildingDto): Promise<BuildingResponseDto> {
    await this.checkPlanLimit(studioId);
    const building = await this.prisma.client.building.create({
      data: {
        name: dto.name,
        address: dto.address,
        city: dto.city,
        cap: dto.cap,
        province: dto.province ?? null,
        country: dto.country ?? 'IT',
        cf: dto.cf,
        iban: dto.iban,
        floors: dto.floors,
        unitsCount: dto.unitsCount,
        elevator: dto.elevator,
        heating: dto.heating,
        yearBuilt: dto.yearBuilt,
        fiscalYearStartMonth: dto.fiscalYearStartMonth ?? 1,
        lateInterestRate: dto.lateInterestRate,
        revisoreObbligatorio: dto.unitsCount > REVISORE_UNITS_THRESHOLD,
        studioId,
      },
    });
    return mapToResponse(building);
  }

  async update(id: string, studioId: string, dto: UpdateBuildingDto): Promise<BuildingResponseDto> {
    await this.resolveBuilding(id, studioId);
    const updated = await this.prisma.client.building.update({
      where: { id },
      data: buildBuildingUpdateData(dto),
    });
    return mapToResponse(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    await this.resolveBuilding(id, studioId);
    await this.prisma.client.building.update({ where: { id }, data: { isActive: false } });
  }

  async restore(id: string, studioId: string): Promise<BuildingResponseDto> {
    const building = await this.prisma.client.building.findUnique({ where: { id } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (building.isActive) {
      throw new ConflictException('BUILDING_ALREADY_ACTIVE');
    }
    await this.checkPlanLimit(studioId);
    const restored = await this.prisma.client.building.update({
      where: { id },
      data: { isActive: true },
    });
    return mapToResponse(restored);
  }

  async getBudgetComparison(id: string, studioId: string, year: number): Promise<BudgetComparisonResponseDto> {
    await this.resolveBuilding(id, studioId);

    const sheets = (await this.prisma.client.balanceSheet.findMany({
      where: { buildingId: id, year },
      include: { lines: { include: { supplier: { select: { id: true, company: true } } } } },
    })) as BalanceSheetRecord[];

    const preventivo = sheets.find((s) => s.type === 'preventivo');
    const consuntivo = sheets.find((s) => s.type === 'consuntivo');

    const txByCategory = await this.getTransactionTotalsByCategory(id, year);
    const lines = this.mergeBudgetLines(preventivo?.lines ?? [], consuntivo?.lines ?? [], txByCategory);
    const totalBudgeted = Number(preventivo?.total ?? 0);
    const totalActual = lines.reduce((s, l) => s + l.actual, 0);

    const dto = new BudgetComparisonResponseDto();
    dto.buildingId = id;
    dto.year = year;
    dto.totalBudgeted = totalBudgeted;
    dto.totalActual = totalActual;
    dto.totalDifference = totalActual - totalBudgeted;
    dto.lines = lines;
    return dto;
  }

  private async getTransactionTotalsByCategory(buildingId: string, year: number): Promise<Map<string, number>> {
    const grouped = await this.prisma.client.transaction.groupBy({
      by: ['category'],
      where: { buildingId, fiscalYear: year, type: 'uscita', isActive: true },
      _sum: { amount: true },
    });
    const map = new Map<string, number>();
    for (const row of grouped) {
      map.set(row.category, Number(row._sum.amount ?? 0));
    }
    return map;
  }

  private mergeBudgetLines(
    preventivoLines: BalanceSheetLineRecord[],
    consuntivoLines: BalanceSheetLineRecord[],
    transactionsByCategory: Map<string, number>,
  ): BudgetComparisonLineDto[] {
    const budgetedMap = aggregateByCategory(preventivoLines);
    const consuntivoMap = aggregateByCategory(consuntivoLines);
    const suppliersMap = collectSuppliersByCategory([...preventivoLines, ...consuntivoLines]);

    const categories = new Set<string>([
      ...budgetedMap.keys(),
      ...consuntivoMap.keys(),
      ...transactionsByCategory.keys(),
    ]);
    const result: BudgetComparisonLineDto[] = [];
    for (const category of categories) {
      const budgeted = budgetedMap.get(category) ?? 0;
      const fromLines = consuntivoMap.get(category);
      const actual = fromLines !== undefined ? fromLines : (transactionsByCategory.get(category) ?? 0);
      const suppliers = suppliersMap.get(category) ?? [];
      result.push({ category, budgeted, actual, difference: actual - budgeted, suppliers });
    }
    return result.sort((a, b) => a.category.localeCompare(b.category));
  }

  private async resolveBuilding(id: string, studioId: string): Promise<BuildingRecord> {
    const building = await this.prisma.client.building.findUnique({ where: { id } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return building;
  }

  private async checkPlanLimit(studioId: string): Promise<void> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      include: { plan: { select: { maxBuildings: true } } },
    });
    if (!studio) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const count = await this.prisma.client.building.count({
      where: { studioId, isActive: true },
    });
    if (count >= studio.plan.maxBuildings) {
      throw new ForbiddenException('PLAN_LIMIT_REACHED');
    }
  }

  private buildListWhere(studioId: string, query: ListBuildingsQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { isActive: query.status !== 'archived', studioId };
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { address: { contains: query.search, mode: 'insensitive' } },
        { city: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.city) {
      where.city = { contains: query.city, mode: 'insensitive' };
    }
    return where;
  }
}
