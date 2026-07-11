import type { ListTransactionsQueryDto } from '@civicozero/shared/dto/finance';

export function buildDateFilter(dateFrom?: string, dateTo?: string): Record<string, Date> | null {
  if (!dateFrom && !dateTo) {
    return null;
  }
  const filter: Record<string, Date> = {};
  if (dateFrom) {
    filter.gte = new Date(dateFrom);
  }
  if (dateTo) {
    filter.lte = new Date(dateTo);
  }
  return filter;
}

function applyScalarFilters(where: Record<string, unknown>, query: ListTransactionsQueryDto): void {
  const scalar = ['buildingId', 'type', 'category', 'source', 'condominoId'] as const;
  for (const key of scalar) {
    const value = query[key];
    if (value) {
      where[key] = value;
    }
  }
}

function applyMaintenanceFilter(where: Record<string, unknown>, query: ListTransactionsQueryDto): void {
  if (query.unlinkedOnly) {
    where.maintenanceId = null;
    return;
  }
  if (query.maintenanceId) {
    where.maintenanceId = query.maintenanceId;
  }
}

export function buildListWhere(studioId: string, query: ListTransactionsQueryDto): Record<string, unknown> {
  const where: Record<string, unknown> = { isActive: true, building: { studioId } };
  applyScalarFilters(where, query);
  if (query.search) {
    where.description = { contains: query.search, mode: 'insensitive' };
  }
  const dateFilter = buildDateFilter(query.dateFrom, query.dateTo);
  if (dateFilter) {
    where.date = dateFilter;
  }
  applyMaintenanceFilter(where, query);
  if (query.fiscalYear !== undefined) {
    where.fiscalYear = query.fiscalYear;
  }
  return where;
}
