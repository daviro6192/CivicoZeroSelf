import { ForbiddenException } from '@nestjs/common';
import type { ListDocumentsQueryDto } from '@civicozero/shared';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';

const BLOCKED_BUILDING_ID = '00000000-0000-0000-0000-000000000000';

interface CondominoScope {
  id: string;
  buildingId: string;
}

async function applyCondominoScope(
  prisma: PrismaService,
  user: AuthenticatedUser,
  where: Record<string, unknown>,
): Promise<CondominoScope | null> {
  const condomino = await resolveOwnCondomino(prisma, user);
  const unitCount = condomino ? await prisma.client.unitCondomino.count({ where: { condominoId: condomino.id } }) : 0;
  const hasAccess = condomino?.isActive && unitCount > 0;
  if (!hasAccess) {
    where.buildingId = BLOCKED_BUILDING_ID;
    return null;
  }
  where.buildingId = condomino.buildingId;
  // Document is visible if shared with all condomini (condominoId == null) or addressed to me.
  where.OR = [{ condominoId: null }, { condominoId: condomino.id }];
  // RAS (sicurezza) documents are studio-only and must never appear in the condomino portal.
  where.category = { not: 'sicurezza' };
  return { id: condomino.id, buildingId: condomino.buildingId };
}

function applySearchFilter(where: Record<string, unknown>, search: string, hasOr: boolean): void {
  const searchClauses = [
    { name: { contains: search, mode: 'insensitive' } },
    { notes: { contains: search, mode: 'insensitive' } },
    { tags: { has: search } },
  ];
  if (hasOr) {
    const existingOr = where.OR;
    delete where.OR;
    where.AND = [{ OR: existingOr }, { OR: searchClauses }];
  } else {
    where.OR = searchClauses;
  }
}

function applyQueryFilters(
  where: Record<string, unknown>,
  user: AuthenticatedUser,
  query: ListDocumentsQueryDto,
  hasExistingOr: boolean,
): void {
  // Security: condomino cannot override its own building scope via query param.
  if (query.buildingId && user.role !== 'condomino') {
    if (user.studioId) {
      // admin/staff: filter by the chosen building but keep studio-wide documents (valid for all buildings)
      where.OR = [
        { buildingId: query.buildingId, building: { studioId: user.studioId } },
        { buildingId: null, uploadedBy: { studioId: user.studioId } },
      ];
    } else {
      where.buildingId = query.buildingId;
    }
  }
  // a condomino filtering by category must still never reach RAS (sicurezza) documents
  if (query.category && !(user.role === 'condomino' && query.category === 'sicurezza')) {
    where.category = query.category;
  }
  if (query.condominoId && user.role !== 'condomino') {
    where.condominoId = query.condominoId;
  }
  if (query.search) {
    applySearchFilter(where, query.search, hasExistingOr);
  }
}

export async function buildDocumentListWhere(
  prisma: PrismaService,
  user: AuthenticatedUser,
  query: ListDocumentsQueryDto,
): Promise<Record<string, unknown>> {
  const where: Record<string, unknown> = {};
  let hasExistingOr = false;
  if (user.role === 'condomino') {
    hasExistingOr = (await applyCondominoScope(prisma, user, where)) !== null;
  } else if (user.role !== 'superuser') {
    if (!user.studioId) {
      throw new ForbiddenException('NO_STUDIO');
    }
    // Include both building-level and studio-wide documents for admin/staff.
    where.OR = [
      { building: { studioId: user.studioId } },
      { buildingId: null, uploadedBy: { studioId: user.studioId } },
    ];
    hasExistingOr = true;
  }
  applyQueryFilters(where, user, query, hasExistingOr);
  return where;
}
