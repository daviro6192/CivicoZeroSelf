import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ListAssembliesQueryDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';
import { AssemblyRecord, ASSEMBLY_FULL_INCLUDE } from './assemblies.mappers';

export interface BuildingOwnership {
  id: string;
  studioId: string;
  isActive: boolean;
}

export function requireStudio(user: AuthenticatedUser): string {
  if (user.role === 'condomino' || !user.studioId) {
    throw new ForbiddenException('NO_STUDIO');
  }
  return user.studioId;
}

export async function verifyBuildingOwnership(
  prisma: PrismaService,
  buildingId: string,
  studioId: string,
): Promise<BuildingOwnership> {
  const building = (await prisma.client.building.findUnique({
    where: { id: buildingId },
    select: { id: true, studioId: true, isActive: true },
  })) as BuildingOwnership | null;
  if (!building || building.studioId !== studioId || !building.isActive) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
  return building;
}

export async function resolveAssembly(
  prisma: PrismaService,
  id: string,
  user: AuthenticatedUser,
): Promise<AssemblyRecord> {
  const assembly = await prisma.client.assembly.findUnique({
    where: { id },
    include: ASSEMBLY_FULL_INCLUDE,
  });
  if (!assembly) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
  await assertOwnership(prisma, assembly as unknown as AssemblyRecord, user);
  return assembly as unknown as AssemblyRecord;
}

export async function assertOwnership(
  prisma: PrismaService,
  assembly: AssemblyRecord,
  user: AuthenticatedUser,
): Promise<void> {
  if (user.role === 'superuser') {
    return;
  }
  if (user.role === 'condomino') {
    const condomino = await resolveOwnCondomino(prisma, user);
    if (!condomino || !condomino.isActive || condomino.buildingId !== assembly.buildingId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return;
  }
  if (!user.studioId || assembly.building?.studioId !== user.studioId) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
}

export async function buildListWhere(
  prisma: PrismaService,
  user: AuthenticatedUser,
  query: ListAssembliesQueryDto,
): Promise<Record<string, unknown>> {
  const where: Record<string, unknown> = {};
  if (user.role === 'condomino') {
    const condomino = await resolveOwnCondomino(prisma, user);
    if (!condomino || !condomino.isActive) {
      where.buildingId = '00000000-0000-0000-0000-000000000000';
    } else {
      where.buildingId = condomino.buildingId;
    }
  } else if (user.role !== 'superuser') {
    if (!user.studioId) {
      throw new ForbiddenException('NO_STUDIO');
    }
    where.building = { studioId: user.studioId };
  }
  if (query.buildingId) {
    where.buildingId = query.buildingId;
  }
  applyStatusFilter(where, query);
  if (query.type) {
    where.type = query.type;
  }
  if (query.search) {
    where.title = { contains: query.search, mode: 'insensitive' };
  }
  return where;
}

function applyStatusFilter(where: Record<string, unknown>, query: ListAssembliesQueryDto): void {
  if (query.status) {
    where.status = query.status;
    return;
  }
  if (query.bucket === 'upcoming') {
    where.status = { in: ['convocata', 'in_corso'] };
  } else if (query.bucket === 'past') {
    where.status = { in: ['conclusa', 'deserta', 'annullata'] };
  }
}
