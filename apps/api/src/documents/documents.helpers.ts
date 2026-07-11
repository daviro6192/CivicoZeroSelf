import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';

const MB_TO_BYTES = 1024 * 1024;

async function assertCondominoOwnership(
  prisma: PrismaService,
  doc: { buildingId: string | null },
  user: AuthenticatedUser,
): Promise<void> {
  if (!doc.buildingId) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
  const condomino = await resolveOwnCondomino(prisma, user);
  if (!condomino || !condomino.isActive || condomino.buildingId !== doc.buildingId) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
}

export async function assertOwnership(
  doc: {
    buildingId: string | null;
    building: { studioId: string } | null;
    uploadedBy?: { studioId?: string | null } | null;
  },
  user: AuthenticatedUser,
  prisma: PrismaService,
): Promise<void> {
  if (user.role === 'superuser') {
    return;
  }
  if (user.role === 'condomino') {
    await assertCondominoOwnership(prisma, doc, user);
    return;
  }
  const docStudioId = doc.building?.studioId ?? doc.uploadedBy?.studioId ?? null;
  if (!user.studioId || docStudioId !== user.studioId) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
}

export async function checkStorageQuota(
  prisma: PrismaService,
  studioId: string,
  additionalBytes: number,
): Promise<void> {
  const studio = await prisma.client.studio.findUnique({
    where: { id: studioId },
    include: { plan: { select: { maxStorageMb: true } } },
  });
  if (!studio) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
  const result = (await prisma.client.document.aggregate({
    where: {
      OR: [{ building: { studioId } }, { buildingId: null, uploadedBy: { studioId } }],
    },
    _sum: { size: true },
  })) as { _sum: { size: number | null } };
  const currentBytes = result._sum.size ?? 0;
  const maxBytes = studio.plan.maxStorageMb * MB_TO_BYTES;
  if (currentBytes + additionalBytes > maxBytes) {
    throw new ForbiddenException('STORAGE_QUOTA_EXCEEDED');
  }
}
