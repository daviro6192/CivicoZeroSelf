import { buildDocumentListWhere } from '../documents.list-where';
import type { AuthenticatedUser } from '../../auth/types';

function mockPrisma(condomino: Record<string, unknown> | null, unitCount = 1): never {
  return {
    client: {
      condomino: { findMany: jest.fn(() => Promise.resolve(condomino ? [condomino] : [])) },
      unitCondomino: { count: jest.fn(() => Promise.resolve(unitCount)) },
    },
  } as never;
}

const ACTIVE_CONDOMINO = { id: 'c1', buildingId: 'b1', isActive: true };
const CONDOMINO = { id: 'u1', role: 'condomino' } as AuthenticatedUser;
const ADMIN = { id: 'a1', role: 'admin', studioId: 's1' } as AuthenticatedUser;

describe('buildDocumentListWhere', () => {
  it('excludes RAS (sicurezza) documents for a condomino', async () => {
    const where = await buildDocumentListWhere(mockPrisma(ACTIVE_CONDOMINO), CONDOMINO, {} as never);
    expect(where.category).toEqual({ not: 'sicurezza' });
    expect(where.buildingId).toBe('b1');
  });

  it('keeps RAS hidden even when a condomino filters by category=sicurezza', async () => {
    const where = await buildDocumentListWhere(mockPrisma(ACTIVE_CONDOMINO), CONDOMINO, {
      category: 'sicurezza',
    } as never);
    expect(where.category).toEqual({ not: 'sicurezza' });
  });

  it('does not exclude sicurezza for admin or staff', async () => {
    const where = await buildDocumentListWhere(mockPrisma(null), ADMIN, {} as never);
    expect(where.category).toBeUndefined();
  });

  it('keeps studio-wide documents when admin filters by a building', async () => {
    const where = await buildDocumentListWhere(mockPrisma(null), ADMIN, { buildingId: 'b9' } as never);
    expect(where.buildingId).toBeUndefined();
    expect(where.OR).toEqual([
      { buildingId: 'b9', building: { studioId: 's1' } },
      { buildingId: null, uploadedBy: { studioId: 's1' } },
    ]);
  });

  it('ignores an arbitrary building filter from a condomino (stays scoped to own building)', async () => {
    const where = await buildDocumentListWhere(mockPrisma(ACTIVE_CONDOMINO), CONDOMINO, {
      buildingId: 'b9',
    } as never);
    expect(where.buildingId).toBe('b1');
  });
});
