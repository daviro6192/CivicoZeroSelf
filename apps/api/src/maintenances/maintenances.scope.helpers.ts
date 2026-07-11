import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';

export async function getCondominoBuildingIds(prisma: PrismaService, user: AuthenticatedUser): Promise<string[]> {
  const condomino = await resolveOwnCondomino(prisma, user);
  return condomino ? [condomino.buildingId] : [];
}

export async function applyMaintenanceScopeFilter(
  prisma: PrismaService,
  where: Record<string, unknown>,
  user: AuthenticatedUser,
): Promise<void> {
  if (user.role === 'superuser') {
    return;
  }
  if (user.role === 'condomino') {
    const buildingIds = await getCondominoBuildingIds(prisma, user);
    where.buildingId = { in: buildingIds };
    return;
  }
  if (user.role === 'supplier') {
    const suppliers = await prisma.client.supplier.findMany({
      where: { userId: user.id, isActive: true },
      select: { id: true },
    });
    where.supplierId = { in: suppliers.map((s) => s.id) };
    return;
  }
  if (!user.studioId) {
    throw new ForbiddenException('NO_STUDIO');
  }
  where.building = { studioId: user.studioId };
}
