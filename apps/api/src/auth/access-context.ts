import { ForbiddenException } from '@nestjs/common';
import type { Request } from 'express';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from './types';
import { resolveOwnCondomino } from './own-condomino.helpers';

export interface AccessContext {
  studioId: string;
  isCondomino: boolean;
  condominoId: string | null;
  buildingId: string | null;
}

export async function resolveAccessContext(prisma: PrismaService, req: Request): Promise<AccessContext> {
  const user = req.user as AuthenticatedUser | undefined;
  if (!user) {
    throw new ForbiddenException('NO_USER');
  }
  if (user.role === 'condomino') {
    const condomino = await resolveOwnCondomino(prisma, user);
    if (!condomino) {
      throw new ForbiddenException('CONDOMINO_NOT_FOUND');
    }
    const building = await prisma.client.building.findUnique({
      where: { id: condomino.buildingId },
      select: { studioId: true },
    });
    if (!building) {
      throw new ForbiddenException('CONDOMINO_NOT_FOUND');
    }
    return {
      studioId: building.studioId,
      isCondomino: true,
      condominoId: condomino.id,
      buildingId: condomino.buildingId,
    };
  }
  if (!user.studioId) {
    throw new ForbiddenException('NO_STUDIO');
  }
  return { studioId: user.studioId, isCondomino: false, condominoId: null, buildingId: null };
}
