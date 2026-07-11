jest.mock('bcrypt', () => ({ hash: jest.fn(() => Promise.resolve('hashed')) }));

import { ConflictException } from '@nestjs/common';
import {
  withCondominoRole,
  assertNoDuplicateCondomino,
  reuseExistingUser,
  createInactiveUser,
} from '../condomini-create.helpers';

function createMocks() {
  const client: any = {
    condomino: { findFirst: jest.fn(() => Promise.resolve(null)) },
    user: {
      create: jest.fn((args: any) => Promise.resolve({ id: 'new-user', ...args.data })),
      update: jest.fn(() => Promise.resolve()),
    },
  };
  return { prisma: { client } };
}

describe('withCondominoRole', () => {
  it('appends condomino to an existing roles array without touching the primary', () => {
    expect(withCondominoRole('admin', ['admin'])).toEqual(['admin', 'condomino']);
  });

  it('seeds the roles array from the primary role when empty', () => {
    expect(withCondominoRole('staff', [])).toEqual(['staff', 'condomino']);
  });

  it('returns null when condomino is already present', () => {
    expect(withCondominoRole('condomino', ['condomino'])).toBeNull();
    expect(withCondominoRole('admin', ['admin', 'condomino'])).toBeNull();
  });
});

describe('assertNoDuplicateCondomino', () => {
  it('throws when a condomino already exists for the (user, building) pair', async () => {
    const { prisma } = createMocks();
    (prisma.client.condomino.findFirst as jest.Mock).mockResolvedValue({ id: 'c1' });
    await expect(assertNoDuplicateCondomino(prisma as any, 'u1', 'b1')).rejects.toThrow(ConflictException);
  });

  it('does nothing when no condomino exists in the building', async () => {
    const { prisma } = createMocks();
    await expect(assertNoDuplicateCondomino(prisma as any, 'u1', 'b1')).resolves.toBeUndefined();
    expect(prisma.client.condomino.findFirst).toHaveBeenCalledWith({
      where: { userId: 'u1', buildingId: 'b1' },
      select: { id: true },
    });
  });
});

describe('reuseExistingUser', () => {
  it('reuses an active user, grants the role and never touches the activation token', async () => {
    const { prisma } = createMocks();
    const user = { id: 'u1', role: 'admin', roles: ['admin'], isActive: true, activationToken: null } as any;
    const result = await reuseExistingUser(prisma as any, user);
    expect(result).toEqual({ userId: 'u1', isActive: true, activationToken: null, isNewUser: false });
    expect(prisma.client.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { roles: ['admin', 'condomino'] },
    });
  });

  it('does not update roles when condomino is already granted', async () => {
    const { prisma } = createMocks();
    const user = { id: 'u1', role: 'condomino', roles: ['condomino'], isActive: true, activationToken: null } as any;
    await reuseExistingUser(prisma as any, user);
    expect(prisma.client.user.update).not.toHaveBeenCalled();
  });

  it('reuses the existing activation token for an inactive user', async () => {
    const { prisma } = createMocks();
    const user = { id: 'u1', role: 'condomino', roles: ['condomino'], isActive: false, activationToken: 'tok' } as any;
    const result = await reuseExistingUser(prisma as any, user);
    expect(result).toEqual({ userId: 'u1', isActive: false, activationToken: 'tok', isNewUser: false });
    // token is reused, no update needed for the token
    expect(prisma.client.user.update).not.toHaveBeenCalled();
  });

  it('regenerates and persists a token for an inactive user without one', async () => {
    const { prisma } = createMocks();
    const user = { id: 'u1', role: 'condomino', roles: ['condomino'], isActive: false, activationToken: null } as any;
    const result = await reuseExistingUser(prisma as any, user);
    expect(result.activationToken).toEqual(expect.any(String));
    expect(prisma.client.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { activationToken: result.activationToken },
    });
  });
});

describe('createInactiveUser', () => {
  it('creates an inactive user with a fresh activation token', async () => {
    const { prisma } = createMocks();
    const dto = { firstName: 'A', lastName: 'B', email: 'a@b.it', buildingId: 'b1' } as any;
    const result = await createInactiveUser(prisma as any, 'st1', dto);
    expect(result).toMatchObject({ userId: 'new-user', isActive: false, isNewUser: true });
    expect(prisma.client.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ email: 'a@b.it', role: 'condomino', studioId: 'st1', isActive: false }),
      }),
    );
  });
});
