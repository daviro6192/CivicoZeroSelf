import { resolveOwnCondomino } from '../own-condomino.helpers';
import type { AuthenticatedUser } from '../types';

const USER_ID = '00000000-0000-0000-0000-000000000300';
const BUILDING_A = '00000000-0000-0000-0000-000000000202';
const BUILDING_B = '00000000-0000-0000-0000-000000000203';
const CONDOMINO_A = '00000000-0000-0000-0000-000000000400';
const CONDOMINO_B = '00000000-0000-0000-0000-000000000401';

interface Row {
  id: string;
  buildingId: string;
  createdAt: Date;
}

function buildPrisma(rows: Row[]): { client: { condomino: { findMany: jest.Mock } } } {
  return {
    client: {
      condomino: { findMany: jest.fn(() => Promise.resolve(rows)) },
    },
  };
}

function buildUser(currentBuildingId?: string | null): AuthenticatedUser {
  return {
    id: USER_ID,
    email: 'a@b.com',
    role: 'condomino',
    roles: ['condomino'],
    studioId: null,
    sessionId: 's1',
    currentBuildingId,
  };
}

const ROW_A: Row = { id: CONDOMINO_A, buildingId: BUILDING_A, createdAt: new Date('2024-01-01') };
const ROW_B: Row = { id: CONDOMINO_B, buildingId: BUILDING_B, createdAt: new Date('2024-06-01') };
const TWO_BUILDINGS: Row[] = [ROW_A, ROW_B];

describe('resolveOwnCondomino', () => {
  it('returns null when the user is not a condomino anywhere', async () => {
    const prisma = buildPrisma([]);
    const result = await resolveOwnCondomino(prisma as never, buildUser(BUILDING_A));
    expect(result).toBeNull();
  });

  it('returns the only membership when the user belongs to one building', async () => {
    const prisma = buildPrisma([ROW_A]);
    const result = await resolveOwnCondomino(prisma as never, buildUser(null));
    expect(result?.id).toBe(CONDOMINO_A);
  });

  it('selects the membership matching currentBuildingId', async () => {
    const prisma = buildPrisma(TWO_BUILDINGS);
    const result = await resolveOwnCondomino(prisma as never, buildUser(BUILDING_B));
    expect(result?.id).toBe(CONDOMINO_B);
  });

  it('falls back to the oldest membership when currentBuildingId is absent', async () => {
    const prisma = buildPrisma(TWO_BUILDINGS);
    const result = await resolveOwnCondomino(prisma as never, buildUser(null));
    expect(result?.id).toBe(CONDOMINO_A);
  });

  it('falls back to the oldest membership when currentBuildingId matches nothing', async () => {
    const prisma = buildPrisma(TWO_BUILDINGS);
    const result = await resolveOwnCondomino(prisma as never, buildUser('unrelated-building'));
    expect(result?.id).toBe(CONDOMINO_A);
  });

  it('queries memberships ordered by createdAt ascending', async () => {
    const prisma = buildPrisma(TWO_BUILDINGS);
    await resolveOwnCondomino(prisma as never, buildUser(null));
    expect(prisma.client.condomino.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      orderBy: { createdAt: 'asc' },
    });
  });
});
