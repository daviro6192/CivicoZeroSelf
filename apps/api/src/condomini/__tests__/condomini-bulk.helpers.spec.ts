jest.mock('bcrypt', () => ({ hash: jest.fn(() => Promise.resolve('hashed')) }));
jest.mock('../../units/units-main.helpers', () => ({ resolveMainOnAttach: jest.fn(() => Promise.resolve(false)) }));

import {
  prefetchBulkContext,
  validateBulkItems,
  executeBulkCreate,
  BulkValidationContext,
  PreparedBulkItem,
} from '../condomini-bulk.helpers';

function baseContext(overrides: Partial<BulkValidationContext> = {}): BulkValidationContext {
  return {
    unitsByNumber: new Map(),
    existingUsersByEmail: new Map(),
    existingCondominoUserIds: new Set(),
    ...overrides,
  };
}

function item(email: string, extra: Record<string, unknown> = {}) {
  return { firstName: 'Mario', lastName: 'Rossi', email, ...extra } as any;
}

describe('prefetchBulkContext', () => {
  it('maps existing users and flags those already condomino in the building', async () => {
    const prisma: any = {
      client: {
        unit: { findMany: jest.fn(() => Promise.resolve([{ id: 'unit1', number: '1A' }])) },
        user: {
          findMany: jest.fn(() =>
            Promise.resolve([{ id: 'u1', email: 'a@b.it', role: 'admin', roles: ['admin'], isActive: true }]),
          ),
        },
        condomino: { findMany: jest.fn(() => Promise.resolve([{ userId: 'u1' }])) },
      },
    };
    const ctx = await prefetchBulkContext(prisma, 'b1', [item('a@b.it', { unitNumber: '1A' })]);
    expect(ctx.existingUsersByEmail.get('a@b.it')).toMatchObject({ id: 'u1', isActive: true });
    expect(ctx.existingCondominoUserIds.has('u1')).toBe(true);
    expect(ctx.unitsByNumber.get('1A')).toMatchObject({ id: 'unit1' });
  });

  it('skips the condomino lookup when no existing users match', async () => {
    const prisma: any = {
      client: {
        unit: { findMany: jest.fn(() => Promise.resolve([])) },
        user: { findMany: jest.fn(() => Promise.resolve([])) },
        condomino: { findMany: jest.fn(() => Promise.resolve([])) },
      },
    };
    const ctx = await prefetchBulkContext(prisma, 'b1', [item('x@y.it')]);
    expect(ctx.existingCondominoUserIds.size).toBe(0);
    expect(prisma.client.condomino.findMany).not.toHaveBeenCalled();
  });
});

describe('validateBulkItems', () => {
  it('does not error on an existing email that is not yet condomino in this building', () => {
    const ctx = baseContext({
      existingUsersByEmail: new Map([['a@b.it', { id: 'u1', role: 'admin', roles: ['admin'], isActive: true }]]),
    });
    expect(validateBulkItems([item('a@b.it')], ctx)).toEqual([]);
  });

  it('errors when the existing user is already condomino in this building', () => {
    const ctx = baseContext({
      existingUsersByEmail: new Map([
        ['a@b.it', { id: 'u1', role: 'condomino', roles: ['condomino'], isActive: true }],
      ]),
      existingCondominoUserIds: new Set(['u1']),
    });
    const errors = validateBulkItems([item('a@b.it')], ctx);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).toContain('presente');
  });

  it('errors on a duplicate email within the file', () => {
    const errors = validateBulkItems([item('a@b.it'), item('a@b.it')], baseContext());
    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).toContain('duplicata');
  });
});

describe('executeBulkCreate', () => {
  function setup() {
    const tx = {
      user: {
        create: jest.fn((args: any) => Promise.resolve({ id: 'new-user', ...args.data })),
        update: jest.fn(() => Promise.resolve()),
      },
      condomino: { create: jest.fn((args: any) => Promise.resolve({ id: 'c1', ...args.data })) },
      unitCondomino: { create: jest.fn(() => Promise.resolve({ id: 'uc1' })) },
    };
    const prisma: any = { client: { $transaction: jest.fn((cb: any) => cb(tx)) } };
    return { prisma, tx };
  }

  function prepared(existingUser?: unknown): PreparedBulkItem {
    return {
      item: item('a@b.it'),
      unitId: '',
      titolo: 'proprietario',
      activationToken: 'tok',
      passwordHash: 'hashed',
      existingUser: existingUser as any,
    };
  }

  it('creates a new user when none exists', async () => {
    const { prisma, tx } = setup();
    await executeBulkCreate(prisma, 'st1', 'b1', [prepared()]);
    expect(tx.user.create).toHaveBeenCalled();
    expect(tx.condomino.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: 'new-user', buildingId: 'b1' }) }),
    );
  });

  it('reuses an active user, grants the role and skips user creation', async () => {
    const { prisma, tx } = setup();
    await executeBulkCreate(prisma, 'st1', 'b1', [
      prepared({ id: 'u1', role: 'admin', roles: ['admin'], isActive: true }),
    ]);
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.user.update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { roles: ['admin', 'condomino'] } });
    expect(tx.condomino.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: 'u1' }) }),
    );
  });

  it('refreshes the activation token when reusing an inactive user', async () => {
    const { prisma, tx } = setup();
    await executeBulkCreate(prisma, 'st1', 'b1', [
      prepared({ id: 'u1', role: 'condomino', roles: ['condomino'], isActive: false }),
    ]);
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.user.update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { activationToken: 'tok' } });
  });
});
