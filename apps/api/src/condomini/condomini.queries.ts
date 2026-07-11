import { NotFoundException } from '@nestjs/common';
import { CondominoSummaryDto, ListCondominiQueryDto, ListRatesQueryDto, NON_TENANT_TITOLI } from '@civicozero/shared';
import { Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CondominoWithDelinquencies, CondominoWithRelations, mapToSummary } from './condomini.mappers';
import { sortCondominiByUnit } from './condomini.list-sort';
import { ExportBuilding, StaleCondomino } from './types';

export const CONDOMINO_INCLUDE = {
  user: {
    select: { id: true, firstName: true, lastName: true, email: true, isActive: true },
  },
  unitCondomini: {
    include: { unit: { include: { building: { select: { id: true, name: true, studioId: true } } } } },
  },
  ibans: { orderBy: { createdAt: 'asc' } as const },
} as const;

export async function getDataForExport(
  prisma: PrismaService,
  buildingId: string,
  studioId: string,
): Promise<{ building: ExportBuilding; condomini: CondominoWithRelations[] }> {
  const building = await prisma.client.building.findUnique({ where: { id: buildingId } });
  if (!building || building.studioId !== studioId) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
  const condomini = await prisma.client.condomino.findMany({
    where: { buildingId, isActive: true },
    include: CONDOMINO_INCLUDE,
    orderBy: { user: { lastName: 'asc' } },
  });
  return { building, condomini: condomini as unknown as CondominoWithRelations[] };
}

export async function findStaleCondomini(prisma: PrismaService, thresholdDays: number): Promise<StaleCondomino[]> {
  const threshold = new Date();
  threshold.setDate(threshold.getDate() - thresholdDays);
  return prisma.client.condomino.findMany({
    where: { isActive: true, updatedAt: { lt: threshold } },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      unitCondomini: {
        include: { unit: { include: { building: { select: { id: true, name: true, studioId: true } } } } },
      },
    },
  });
}

export async function findWithRelations(prisma: PrismaService, id: string): Promise<CondominoWithRelations> {
  const record = await prisma.client.condomino.findUnique({
    where: { id },
    include: CONDOMINO_INCLUDE,
  });
  if (!record) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
  return record as unknown as CondominoWithRelations;
}

export async function getStudioBuildingNames(prisma: PrismaService, studioId: string): Promise<Map<string, string>> {
  const buildings = await prisma.client.building.findMany({
    where: { studioId },
    select: { id: true, name: true },
  });
  return new Map(buildings.map((b) => [b.id, b.name]));
}

// building name is normally derived from a unit assignment; condomini without a unit have
// none, so fall back to the building itself to keep the list column populated
export function withResolvedBuildingName(
  summary: CondominoSummaryDto,
  buildingId: string,
  names: Map<string, string>,
): CondominoSummaryDto {
  if (!summary.buildingName) {
    summary.buildingName = names.get(buildingId) ?? '';
  }
  return summary;
}

// unit code lives on a to-many relation Prisma cannot orderBy: sort and paginate in memory
export function paginateCondomini(
  all: CondominoWithDelinquencies[],
  query: ListCondominiQueryDto,
  names: Map<string, string>,
): { data: CondominoSummaryDto[]; total: number } {
  const sorted = sortCondominiByUnit(all);
  const limit = query.limit ?? 20;
  const start = ((query.page ?? 1) - 1) * limit;
  const data = sorted
    .slice(start, start + limit)
    .map((c) => withResolvedBuildingName(mapToSummary(c), c.buildingId, names));
  return { data, total: sorted.length };
}

export async function getUnpaidTotal(prisma: PrismaService, condominoId: string): Promise<number> {
  const agg = await prisma.client.rate.aggregate({
    where: {
      status: { not: 'paid' },
      unit: { unitCondomini: { some: { condominoId, titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } } } },
    },
    _sum: { amount: true, paidAmount: true },
  });
  return Number(agg._sum.amount ?? 0) - Number(agg._sum.paidAmount ?? 0);
}

export async function resolveBuildingName(
  prisma: PrismaService,
  newBuildingId: string | undefined,
  currentBuildingId: string,
  currentName: string,
): Promise<string> {
  if (newBuildingId === undefined || newBuildingId === currentBuildingId) {
    return currentName;
  }
  const building = await prisma.client.building.findUnique({ where: { id: newBuildingId } });
  return building?.name ?? currentName;
}

export async function buildListWhere(
  prisma: PrismaService,
  studioId: string,
  query: ListCondominiQueryDto,
): Promise<Record<string, unknown>> {
  const studioBuildings = await prisma.client.building.findMany({
    where: { studioId },
    select: { id: true },
  });
  const where: Record<string, unknown> = { isActive: true, buildingId: { in: studioBuildings.map((b) => b.id) } };
  if (query.buildingId) {
    where.buildingId = query.buildingId;
  }
  if (query.search) {
    where.user = {
      OR: [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ],
    };
  }
  if (query.delinquent) {
    where.delinquencies = { some: {} };
  }
  return where;
}

export function buildRatesWhere(condominoId: string, query: ListRatesQueryDto): Record<string, unknown> {
  const where: Record<string, unknown> = {
    unit: {
      unitCondomini: {
        some: { condominoId, titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } },
      },
    },
  };
  if (query.year) {
    where.year = query.year;
  }
  if (query.quarter) {
    where.quarter = query.quarter;
  }
  if (query.status) {
    where.status = query.status;
  }
  return where;
}
