import { ForbiddenException } from '@nestjs/common';
import { resolveAccessContext } from '../access-context';

const STUDIO_ID = '00000000-0000-0000-0000-000000000001';
const USER_ID = '00000000-0000-0000-0000-000000000309';
const CONDOMINO_A = '00000000-0000-0000-0000-000000000400';
const CONDOMINO_B = '00000000-0000-0000-0000-000000000401';
const BUILDING_A = '00000000-0000-0000-0000-000000000202';
const BUILDING_B = '00000000-0000-0000-0000-000000000203';

interface CondominoRow {
  id: string;
  buildingId: string;
  createdAt: Date;
}

function buildPrisma(opts: { condomini?: CondominoRow[]; building?: { studioId: string } | null }): {
  client: {
    condomino: { findMany: jest.Mock };
    building: { findUnique: jest.Mock };
  };
} {
  return {
    client: {
      condomino: { findMany: jest.fn(() => Promise.resolve(opts.condomini ?? [])) },
      building: { findUnique: jest.fn(() => Promise.resolve(opts.building ?? null)) },
    },
  };
}

describe('resolveAccessContext', () => {
  it('returns studioId for admin/staff with studioId set', async () => {
    const prisma = buildPrisma({});
    const req = { user: { id: 'u', role: 'admin', studioId: STUDIO_ID } } as never;
    const ctx = await resolveAccessContext(prisma as never, req);
    expect(ctx).toEqual({
      studioId: STUDIO_ID,
      isCondomino: false,
      condominoId: null,
      buildingId: null,
    });
  });

  it('throws Forbidden if user missing', async () => {
    const prisma = buildPrisma({});
    const req = { user: undefined } as never;
    await expect(resolveAccessContext(prisma as never, req)).rejects.toThrow(ForbiddenException);
  });

  it('throws Forbidden if admin/staff without studioId', async () => {
    const prisma = buildPrisma({});
    const req = { user: { id: 'u', role: 'staff', studioId: null } } as never;
    await expect(resolveAccessContext(prisma as never, req)).rejects.toThrow(ForbiddenException);
  });

  it('resolves condomino context with derived studioId from building', async () => {
    const prisma = buildPrisma({
      condomini: [{ id: CONDOMINO_A, buildingId: BUILDING_A, createdAt: new Date('2024-01-01') }],
      building: { studioId: STUDIO_ID },
    });
    const req = { user: { id: USER_ID, role: 'condomino', studioId: null } } as never;
    const ctx = await resolveAccessContext(prisma as never, req);
    expect(ctx).toEqual({
      studioId: STUDIO_ID,
      isCondomino: true,
      condominoId: CONDOMINO_A,
      buildingId: BUILDING_A,
    });
  });

  it('throws Forbidden if condomino record not found', async () => {
    const prisma = buildPrisma({ condomini: [] });
    const req = { user: { id: USER_ID, role: 'condomino', studioId: null } } as never;
    await expect(resolveAccessContext(prisma as never, req)).rejects.toThrow(ForbiddenException);
  });

  describe('multi-building selection', () => {
    const condomini: CondominoRow[] = [
      { id: CONDOMINO_A, buildingId: BUILDING_A, createdAt: new Date('2024-01-01') },
      { id: CONDOMINO_B, buildingId: BUILDING_B, createdAt: new Date('2024-06-01') },
    ];

    it('selects the condomino matching the x-building-id header', async () => {
      const prisma = buildPrisma({ condomini, building: { studioId: STUDIO_ID } });
      const req = { user: { id: USER_ID, role: 'condomino', studioId: null, currentBuildingId: BUILDING_B } } as never;
      const ctx = await resolveAccessContext(prisma as never, req);
      expect(ctx.condominoId).toBe(CONDOMINO_B);
      expect(ctx.buildingId).toBe(BUILDING_B);
    });

    it('falls back to the oldest condomino when the header is absent', async () => {
      const prisma = buildPrisma({ condomini, building: { studioId: STUDIO_ID } });
      const req = { user: { id: USER_ID, role: 'condomino', studioId: null } } as never;
      const ctx = await resolveAccessContext(prisma as never, req);
      expect(ctx.condominoId).toBe(CONDOMINO_A);
      expect(ctx.buildingId).toBe(BUILDING_A);
    });

    it('falls back to the oldest condomino when the header does not match any membership', async () => {
      const prisma = buildPrisma({ condomini, building: { studioId: STUDIO_ID } });
      const req = {
        user: { id: USER_ID, role: 'condomino', studioId: null, currentBuildingId: 'unrelated-building' },
      } as never;
      const ctx = await resolveAccessContext(prisma as never, req);
      expect(ctx.condominoId).toBe(CONDOMINO_A);
      expect(ctx.buildingId).toBe(BUILDING_A);
    });
  });
});
