import { ForbiddenException } from '@nestjs/common';
import { CreateTicketDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';

export interface ResolvedCondomino {
  id: string;
  firstName: string;
  lastName: string;
}

async function resolveActiveOwnCondomino(prisma: PrismaService, user: AuthenticatedUser): Promise<ResolvedCondomino> {
  const own = await resolveOwnCondomino(prisma, user);
  if (!own?.isActive) {
    throw new ForbiddenException('CONDOMINO_NOT_ACTIVE');
  }
  const owner = await prisma.client.user.findUnique({
    where: { id: own.userId },
    select: { firstName: true, lastName: true },
  });
  return { id: own.id, firstName: owner?.firstName ?? '', lastName: owner?.lastName ?? '' };
}

async function resolveTargetCondomino(
  prisma: PrismaService,
  studioId: string,
  condominoId: string,
): Promise<ResolvedCondomino> {
  const target = await prisma.client.condomino.findUnique({
    where: { id: condominoId },
    select: {
      id: true,
      isActive: true,
      buildingId: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });
  if (!target?.isActive) {
    throw new ForbiddenException('CONDOMINO_NOT_FOUND');
  }
  const building = await prisma.client.building.findUnique({
    where: { id: target.buildingId },
    select: { studioId: true },
  });
  if (!building || building.studioId !== studioId) {
    throw new ForbiddenException('CONDOMINO_NOT_FOUND');
  }
  return { id: target.id, firstName: target.user.firstName, lastName: target.user.lastName };
}

export async function resolveCondominoForCreate(
  prisma: PrismaService,
  dto: CreateTicketDto,
  user: AuthenticatedUser,
): Promise<ResolvedCondomino> {
  if (user.role === 'condomino') {
    return resolveActiveOwnCondomino(prisma, user);
  }
  if (!dto.condominoId || !user.studioId) {
    throw new ForbiddenException('CONDOMINO_NOT_FOUND');
  }
  return resolveTargetCondomino(prisma, user.studioId, dto.condominoId);
}
