jest.mock('bcrypt', () => ({ hash: jest.fn(() => Promise.resolve('hashed')) }));
jest.mock('../../email/templates/render', () => ({
  renderCondominoInvite: jest.fn(() => Promise.resolve('<html>invite</html>')),
}));

import { NotFoundException } from '@nestjs/common';
import { BuildingsBulkImportService } from '../buildings-bulk-import.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1' };

function createMocks() {
  const txClient = {
    unit: {
      create: jest.fn(({ data }: any) => Promise.resolve({ id: `unit-${data.number as string}`, ...data })),
      findUnique: jest.fn(() => Promise.resolve(null)),
    },
    user: {
      create: jest.fn((args: any) => Promise.resolve({ id: `u-${args.data.email as string}` })),
      update: jest.fn(() => Promise.resolve()),
    },
    condomino: { create: jest.fn(() => Promise.resolve({ id: 'cond-1' })) },
    unitCondomino: { create: jest.fn(() => Promise.resolve({ id: 'uc-1' })) },
  };
  return {
    txClient,
    prisma: {
      client: {
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
          update: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        unit: { findMany: jest.fn(() => Promise.resolve([])), count: jest.fn(() => Promise.resolve(0)) },
        user: { findMany: jest.fn(() => Promise.resolve([])) },
        condomino: { findMany: jest.fn(() => Promise.resolve([])) },
        $transaction: jest.fn(async (cb: any) => cb(txClient)),
      },
    },
    emailQueue: { enqueue: jest.fn(() => Promise.resolve()) },
    transactionalEmail: { send: jest.fn(() => Promise.resolve('job-1')) },
    config: { getOrThrow: jest.fn(() => 'http://localhost') },
  };
}

describe('BuildingsBulkImportService', () => {
  let service: BuildingsBulkImportService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new BuildingsBulkImportService(
      mocks.prisma as any,
      mocks.emailQueue as any,
      mocks.transactionalEmail as any,
      mocks.config as any,
    );
  });

  it('rejects unknown building', async () => {
    (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValueOnce(null);
    await expect(service.run('st1', 'b1', { units: [], condomini: [] })).rejects.toThrow(NotFoundException);
  });

  it('creates units and condomini end-to-end', async () => {
    const dto = {
      units: [{ number: '12A', floor: 3, type: 'appartamento', sqm: 85, millesimi: 120 } as any],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: '12A',
          titolo: 'proprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.unitsCreated).toBe(1);
    expect(res.condominiCreated).toBe(1);
    expect(res.errors).toEqual([]);
    expect(mocks.txClient.unit.create).toHaveBeenCalled();
    expect(mocks.txClient.unitCondomino.create).toHaveBeenCalled();
  });

  it('returns errors and does not write if duplicate unit number in DB', async () => {
    (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValueOnce([{ number: '12A', unitCondomini: [] }]);
    const dto = {
      units: [{ number: '12A', floor: 3, type: 'appartamento', sqm: 85, millesimi: 120 } as any],
      condomini: [],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.unitsCreated).toBe(0);
    expect(res.errors[0]).toMatchObject({ scope: 'unit', identifier: '12A' });
    expect(mocks.prisma.client.$transaction).not.toHaveBeenCalled();
  });

  it('rejects condomino referring to unknown unit number', async () => {
    const dto = {
      units: [],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: 'XX',
          titolo: 'proprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors[0]).toMatchObject({ scope: 'condomino', identifier: 'mario@example.com' });
    expect(res.condominiCreated).toBe(0);
  });

  it('accepts condomino referring to unit existing in DB only', async () => {
    (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValueOnce([{ number: '99X', unitCondomini: [] }]);
    (mocks.txClient.unit.findUnique as jest.Mock).mockResolvedValue({ id: 'unit-99X' });
    const dto = {
      units: [],
      condomini: [
        {
          firstName: 'Anna',
          lastName: 'Neri',
          email: 'anna@example.com',
          unitNumber: '99X',
          titolo: 'proprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors).toEqual([]);
    expect(res.condominiCreated).toBe(1);
  });

  it('groups the same email on multiple rows into one condomino with multiple unit assignments', async () => {
    const dto = {
      units: [
        { number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any,
        { number: 'F1', floor: 0, type: 'box_auto', sqm: 15, millesimi: 10 } as any,
        { number: 'AC1', floor: -1, type: 'cantina', sqm: 8, millesimi: 5 } as any,
      ],
      condomini: [
        {
          firstName: 'Alessandro',
          lastName: 'Alessi',
          email: 'ale@example.com',
          unitNumber: '1A',
          titolo: 'proprietario',
        } as any,
        {
          firstName: 'Alessandro',
          lastName: 'Alessi',
          email: 'ale@example.com',
          unitNumber: 'F1',
          titolo: 'proprietario',
        } as any,
        {
          firstName: 'Alessandro',
          lastName: 'Alessi',
          email: 'ale@example.com',
          unitNumber: 'AC1',
          titolo: 'proprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors).toEqual([]);
    expect(res.condominiCreated).toBe(1);
    expect(mocks.txClient.user.create).toHaveBeenCalledTimes(1);
    expect(mocks.txClient.condomino.create).toHaveBeenCalledTimes(1);
    expect(mocks.txClient.unitCondomino.create).toHaveBeenCalledTimes(3);
  });

  it('rejects the same email on multiple rows with different personal data', async () => {
    const dto = {
      units: [{ number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any],
      condomini: [
        {
          firstName: 'Alessandro',
          lastName: 'Alessi',
          email: 'ale@example.com',
          unitNumber: '1A',
          titolo: 'proprietario',
        } as any,
        { firstName: 'Marco', lastName: 'Bianchi', email: 'ale@example.com', titolo: 'affittuario' } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.condominiCreated).toBe(0);
    expect(res.errors.some((e) => e.message.includes('dati anagrafici diversi'))).toBe(true);
    expect(mocks.prisma.client.$transaction).not.toHaveBeenCalled();
  });

  it('marks the flagged owner as main and the other as not main', async () => {
    const dto = {
      units: [{ number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: '1A',
          titolo: 'proprietario',
          mainOwner: true,
        } as any,
        {
          firstName: 'Anna',
          lastName: 'Neri',
          email: 'anna@example.com',
          unitNumber: '1A',
          titolo: 'comproprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors).toEqual([]);
    const calls = (mocks.txClient.unitCondomino.create as jest.Mock).mock.calls.map((c) => c[0].data);
    expect(calls).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ titolo: 'proprietario', isMain: true }),
        expect.objectContaining({ titolo: 'comproprietario', isMain: false }),
      ]),
    );
  });

  it('auto-assigns main to a sole owner and a sole tenant without explicit flags', async () => {
    const dto = {
      units: [{ number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: '1A',
          titolo: 'proprietario',
        } as any,
        {
          firstName: 'Anna',
          lastName: 'Neri',
          email: 'anna@example.com',
          unitNumber: '1A',
          titolo: 'affittuario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors).toEqual([]);
    const calls = (mocks.txClient.unitCondomino.create as jest.Mock).mock.calls.map((c) => c[0].data);
    expect(calls).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ titolo: 'proprietario', isMain: true }),
        expect.objectContaining({ titolo: 'affittuario', isMain: true }),
      ]),
    );
  });

  it('rejects multiple owners with no main owner selected', async () => {
    const dto = {
      units: [{ number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: '1A',
          titolo: 'proprietario',
        } as any,
        {
          firstName: 'Anna',
          lastName: 'Neri',
          email: 'anna@example.com',
          unitNumber: '1A',
          titolo: 'comproprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors.some((e) => e.message.includes('Selezionare un proprietario principale'))).toBe(true);
    expect(mocks.prisma.client.$transaction).not.toHaveBeenCalled();
  });

  it('rejects multiple tenants both flagged as main', async () => {
    const dto = {
      units: [{ number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: '1A',
          titolo: 'affittuario',
          mainTenant: true,
        } as any,
        {
          firstName: 'Anna',
          lastName: 'Neri',
          email: 'anna@example.com',
          unitNumber: '1A',
          titolo: 'comodatario',
          mainTenant: true,
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors.some((e) => e.message.includes('Piu di un affittuario principale'))).toBe(true);
  });

  it('rejects main flag incoherent with titolo', async () => {
    const dto = {
      units: [{ number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: '1A',
          titolo: 'affittuario',
          mainOwner: true,
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors.some((e) => e.message.includes('Proprietario principale valido solo'))).toBe(true);
  });

  it('rejects a flagged owner when the db unit already has a main owner', async () => {
    (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValueOnce([
      { number: '99X', unitCondomini: [{ titolo: 'proprietario', isMain: true }] },
    ]);
    const dto = {
      units: [],
      condomini: [
        {
          firstName: 'Anna',
          lastName: 'Neri',
          email: 'anna@example.com',
          unitNumber: '99X',
          titolo: 'comproprietario',
          mainOwner: true,
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors.some((e) => e.message.includes('ha gia un proprietario principale'))).toBe(true);
  });

  it('does not auto-assign main when the db unit already has owners', async () => {
    (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValueOnce([
      { number: '99X', unitCondomini: [{ titolo: 'proprietario', isMain: true }] },
    ]);
    (mocks.txClient.unit.findUnique as jest.Mock).mockResolvedValue({ id: 'unit-99X' });
    const dto = {
      units: [],
      condomini: [
        {
          firstName: 'Anna',
          lastName: 'Neri',
          email: 'anna@example.com',
          unitNumber: '99X',
          titolo: 'comproprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors).toEqual([]);
    const calls = (mocks.txClient.unitCondomino.create as jest.Mock).mock.calls.map((c) => c[0].data);
    expect(calls).toEqual([expect.objectContaining({ titolo: 'comproprietario', isMain: false })]);
  });

  it('reuses an existing account instead of creating a new user', async () => {
    (mocks.prisma.client.user.findMany as jest.Mock).mockResolvedValueOnce([
      { id: 'u-mario', email: 'mario@example.com', role: 'admin', roles: ['admin'], isActive: true },
    ]);
    const dto = {
      units: [{ number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: '1A',
          titolo: 'proprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.errors).toEqual([]);
    expect(res.condominiCreated).toBe(1);
    expect(mocks.txClient.user.create).not.toHaveBeenCalled();
    expect(mocks.txClient.user.update).toHaveBeenCalledWith({
      where: { id: 'u-mario' },
      data: { roles: ['admin', 'condomino'] },
    });
    expect(mocks.txClient.condomino.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: 'u-mario' }) }),
    );
  });

  it('rejects an email already condomino in the target building', async () => {
    (mocks.prisma.client.user.findMany as jest.Mock).mockResolvedValueOnce([
      { id: 'u-mario', email: 'mario@example.com', role: 'condomino', roles: ['condomino'], isActive: true },
    ]);
    (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValueOnce([{ userId: 'u-mario' }]);
    const dto = {
      units: [{ number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any],
      condomini: [
        {
          firstName: 'Mario',
          lastName: 'Rossi',
          email: 'mario@example.com',
          unitNumber: '1A',
          titolo: 'proprietario',
        } as any,
      ],
    };
    const res = await service.run('st1', 'b1', dto);
    expect(res.condominiCreated).toBe(0);
    expect(res.errors.some((e) => e.message.includes('presente'))).toBe(true);
    expect(mocks.prisma.client.$transaction).not.toHaveBeenCalled();
  });

  it('sends a single invite per person even with multiple units', async () => {
    const dto = {
      sendInvite: true,
      units: [
        { number: '1A', floor: 1, type: 'appartamento', sqm: 80, millesimi: 100 } as any,
        { number: 'F1', floor: 0, type: 'box_auto', sqm: 15, millesimi: 10 } as any,
      ],
      condomini: [
        {
          firstName: 'Alessandro',
          lastName: 'Alessi',
          email: 'ale@example.com',
          unitNumber: '1A',
          titolo: 'proprietario',
        } as any,
        {
          firstName: 'Alessandro',
          lastName: 'Alessi',
          email: 'ale@example.com',
          unitNumber: 'F1',
          titolo: 'proprietario',
        } as any,
      ],
    };
    await service.run('st1', 'b1', dto);
    expect(mocks.emailQueue.enqueue).toHaveBeenCalledTimes(1);
  });
});
