import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { requireStudio, verifyBuildingOwnership, buildListWhere } from '../assemblies.access';
import { AuthenticatedUser } from '../../auth/types';

describe('requireStudio', () => {
  it('returns studioId for admin', () => {
    expect(requireStudio({ id: 'u1', role: 'admin', studioId: 'st1' } as AuthenticatedUser)).toBe('st1');
  });

  it('throws for condomino', () => {
    expect(() => requireStudio({ id: 'u1', role: 'condomino' } as AuthenticatedUser)).toThrow(ForbiddenException);
  });

  it('throws when studioId is missing', () => {
    expect(() => requireStudio({ id: 'u1', role: 'admin' } as AuthenticatedUser)).toThrow(ForbiddenException);
  });
});

describe('verifyBuildingOwnership', () => {
  it('throws when building not found', async () => {
    const prisma = { client: { building: { findUnique: jest.fn(() => Promise.resolve(null)) } } };
    await expect(verifyBuildingOwnership(prisma as never, 'b1', 'st1')).rejects.toThrow(NotFoundException);
  });

  it('throws when studio mismatch', async () => {
    const prisma = {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve({ id: 'b1', studioId: 'other', isActive: true })) },
      },
    };
    await expect(verifyBuildingOwnership(prisma as never, 'b1', 'st1')).rejects.toThrow(NotFoundException);
  });

  it('returns building when valid', async () => {
    const prisma = {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve({ id: 'b1', studioId: 'st1', isActive: true })) },
      },
    };
    const result = await verifyBuildingOwnership(prisma as never, 'b1', 'st1');
    expect(result.id).toBe('b1');
  });
});

describe('buildListWhere', () => {
  it('scopes by studioId for staff', async () => {
    const prisma = {} as never;
    const user = { id: 'u1', role: 'staff', studioId: 'st1' } as AuthenticatedUser;
    const where = await buildListWhere(prisma, user, {} as never);
    expect(where).toEqual({ building: { studioId: 'st1' } });
  });

  it('scopes by buildingId for active condomino', async () => {
    const prisma = {
      client: {
        condomino: {
          findMany: jest.fn(() => Promise.resolve([{ id: 'c1', buildingId: 'b1', isActive: true }])),
        },
      },
    } as never;
    const user = { id: 'u1', role: 'condomino' } as AuthenticatedUser;
    const where = await buildListWhere(prisma, user, {} as never);
    expect(where).toEqual({ buildingId: 'b1' });
  });

  it('adds status filter', async () => {
    const prisma = {} as never;
    const user = { id: 'u1', role: 'superuser' } as AuthenticatedUser;
    const where = await buildListWhere(prisma, user, { status: 'convocata' } as never);
    expect(where.status).toBe('convocata');
  });
});
