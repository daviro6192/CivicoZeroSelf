import { Prisma } from '@prisma/client';
import { SupplierRatingAggregateDto, SupplierRatingDistributionDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

export async function recomputeSupplierRating(prisma: PrismaService, supplierId: string): Promise<void> {
  const agg = await prisma.client.supplierRating.aggregate({
    where: { supplierId },
    _avg: { score: true },
    _count: { _all: true },
  });
  const average = agg._avg.score === null ? null : new Prisma.Decimal(agg._avg.score.toFixed(2));
  await prisma.client.supplier.update({
    where: { id: supplierId },
    data: {
      rating: average,
      ratingsCount: agg._count._all,
    },
  });
}

export async function buildAggregate(prisma: PrismaService, supplierId: string): Promise<SupplierRatingAggregateDto> {
  const grouped = await prisma.client.supplierRating.groupBy({
    by: ['score'],
    where: { supplierId },
    _count: { _all: true },
  });
  const distribution: SupplierRatingDistributionDto = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
  let count = 0;
  let sum = 0;
  for (const g of grouped) {
    const key = String(g.score) as '1' | '2' | '3' | '4' | '5';
    distribution[key] = g._count._all;
    count += g._count._all;
    sum += g.score * g._count._all;
  }
  const average = count > 0 ? Math.round((sum / count) * 100) / 100 : 0;
  return { average, count, distribution };
}

// Condomino can rate a supplier only if there is at least one completed
// maintenance assigned to that supplier on the condomino's building.
// Rationale: rating must be based on real experience, not just association.
export async function condominoCanRate(
  prisma: PrismaService,
  supplierId: string,
  condominoUserId: string,
): Promise<boolean> {
  const condomini = await prisma.client.condomino.findMany({
    where: { userId: condominoUserId },
    select: { buildingId: true },
  });
  if (condomini.length === 0) {
    return false;
  }
  const buildingIds = condomini.map((c) => c.buildingId);
  const completedMaintenance = await prisma.client.maintenance.findFirst({
    where: { supplierId, buildingId: { in: buildingIds }, status: 'completato' },
    select: { id: true },
  });
  return completedMaintenance !== null;
}
