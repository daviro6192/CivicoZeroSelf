import { UnauthorizedException } from '@nestjs/common';
import { assertCondominoHasUnit } from '../auth.login.helpers';

function buildPrisma(rows: { _count: { unitCondomini: number } }[]): {
  client: { condomino: { findMany: jest.Mock } };
} {
  return {
    client: {
      condomino: { findMany: jest.fn(() => Promise.resolve(rows)) },
    },
  };
}

describe('assertCondominoHasUnit', () => {
  it('is a no-op for non-condomino roles', async () => {
    const prisma = buildPrisma([]);
    await expect(assertCondominoHasUnit(prisma as never, { id: 'u1', role: 'admin' })).resolves.toBeUndefined();
    expect(prisma.client.condomino.findMany).not.toHaveBeenCalled();
  });

  it('throws when the condomino has no membership at all', async () => {
    const prisma = buildPrisma([]);
    await expect(assertCondominoHasUnit(prisma as never, { id: 'u1', role: 'condomino' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('allows login when at least one membership has units', async () => {
    const prisma = buildPrisma([{ _count: { unitCondomini: 0 } }, { _count: { unitCondomini: 2 } }]);
    await expect(assertCondominoHasUnit(prisma as never, { id: 'u1', role: 'condomino' })).resolves.toBeUndefined();
  });

  it('throws when every membership has zero units', async () => {
    const prisma = buildPrisma([{ _count: { unitCondomini: 0 } }, { _count: { unitCondomini: 0 } }]);
    await expect(assertCondominoHasUnit(prisma as never, { id: 'u1', role: 'condomino' })).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
