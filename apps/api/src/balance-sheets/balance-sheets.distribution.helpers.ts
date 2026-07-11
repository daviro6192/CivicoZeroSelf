import { Titolo } from '@prisma/client';
import { NON_TENANT_TITOLI } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

export async function collectMillesimiByCondomino(
  prisma: PrismaService,
  buildingId: string,
): Promise<Map<string, { name: string; millesimi: number }>> {
  const units = await prisma.client.unit.findMany({
    where: { buildingId },
    include: {
      unitCondomini: {
        where: { titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } },
        include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
      },
    },
  });
  const map = new Map<string, { name: string; millesimi: number }>();
  for (const unit of units) {
    const ucs = unit.unitCondomini;
    if (ucs.length === 0) {
      continue;
    }
    const sharePerOwner = Number(unit.millesimi) / ucs.length;
    for (const uc of ucs) {
      const existing = map.get(uc.condominoId);
      const name = `${uc.condomino.user.firstName} ${uc.condomino.user.lastName}`;
      if (existing) {
        existing.millesimi += sharePerOwner;
      } else {
        map.set(uc.condominoId, { name, millesimi: sharePerOwner });
      }
    }
  }
  return map;
}

export async function collectPaidByCondomino(
  prisma: PrismaService,
  buildingId: string,
  year: number,
): Promise<Map<string, number>> {
  const rates = await prisma.client.rate.findMany({
    where: { buildingId, year },
    include: {
      unit: {
        include: {
          unitCondomini: {
            where: { titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } },
            select: { condominoId: true },
          },
        },
      },
    },
  });
  const map = new Map<string, number>();
  for (const rate of rates) {
    const ucs = rate.unit.unitCondomini;
    if (ucs.length === 0) {
      continue;
    }
    const sharePaid = Number(rate.paidAmount) / ucs.length;
    for (const uc of ucs) {
      const current = map.get(uc.condominoId) ?? 0;
      map.set(uc.condominoId, current + sharePaid);
    }
  }
  return map;
}
