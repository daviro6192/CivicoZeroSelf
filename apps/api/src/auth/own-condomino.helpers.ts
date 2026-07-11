import type { Condomino } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from './types';

export type OwnCondominoUser = Pick<AuthenticatedUser, 'id' | 'currentBuildingId'>;

/**
 * Resolve the condomino record the authenticated user is currently acting as.
 *
 * A user can be a condomino in several buildings. The active one is the record
 * whose building matches the `x-building-id` header (currentBuildingId); when
 * the header is absent or does not match any membership, the oldest membership
 * (first by createdAt) is used as a stable fallback. Returns null when the user
 * is not a condomino anywhere.
 */
export async function resolveOwnCondomino(prisma: PrismaService, user: OwnCondominoUser): Promise<Condomino | null> {
  const condomini = await prisma.client.condomino.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
  });
  const [first] = condomini;
  if (!first) {
    return null;
  }
  if (user.currentBuildingId) {
    const selected = condomini.find((c) => c.buildingId === user.currentBuildingId);
    if (selected) {
      return selected;
    }
  }
  return first;
}
