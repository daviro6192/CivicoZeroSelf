jest.mock('../../email/templates/render', () => ({
  renderCondominoInvite: jest.fn(() => Promise.resolve('<html>invite</html>')),
  renderSimpleNotification: jest.fn(() => Promise.resolve('<html>linked</html>')),
}));

import { NotFoundException, ConflictException, ForbiddenException, GoneException } from '@nestjs/common';
import { CondominiService } from '../condomini.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(() => Promise.resolve('hashed')),
}));

jest.mock('qrcode', () => ({
  toDataURL: jest.fn(() => Promise.resolve('data:image/png;base64,qrcode')),
}));

const MOCK_BUILDING = {
  id: 'b1',
  name: 'Aurora',
  studioId: 'st1',
  address: 'Via Roma 1',
  city: 'Milano',
  cap: '20100',
};
// prisma Decimal columns are read via Number(...) in the mappers; simulate them with
// objects exposing toNumber() (matching @prisma/client Decimal runtime shape).
function decimal(value: number) {
  return { toNumber: () => value, valueOf: () => value, toString: () => String(value) };
}
const MOCK_UNIT = {
  id: 'unit1',
  buildingId: 'b1',
  number: '12A',
  floor: 1,
  type: 'apartment',
  sqm: decimal(80),
  millesimi: decimal(45.5),
  foglio: null,
  particella: null,
  subalterno: null,
  categoriaCatastale: null,
  renditaCatastale: null,
  building: MOCK_BUILDING,
};
const MOCK_USER = { id: 'u1', firstName: 'Mario', lastName: 'Bianchi', email: 'mario@test.it', isActive: false };
// post n:m refactor: a condomino owns units through the UnitCondomino join model,
// exposed as the unitCondomini array (each row carries the unit + its titolo).
const MOCK_UNIT_CONDOMINO = { id: 'uc1', unitId: 'unit1', condominoId: 'c1', titolo: 'proprietario', unit: MOCK_UNIT };
const MOCK_CONDOMINO = {
  id: 'c1',
  userId: 'u1',
  buildingId: 'b1',
  phone: null,
  codiceFiscale: null,
  dateOfBirth: null,
  placeOfBirth: null,
  residenza: null,
  isActive: true,
  sharingMethod: 'email',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  user: MOCK_USER,
  unitCondomini: [MOCK_UNIT_CONDOMINO],
  ibans: [],
  _count: { delinquencies: 0 },
};

function createMocks() {
  const client: any = {
    condomino: {
      findUnique: jest.fn(() => Promise.resolve(MOCK_CONDOMINO)),
      findFirst: jest.fn(() => Promise.resolve(MOCK_CONDOMINO)),
      findMany: jest.fn(() => Promise.resolve([MOCK_CONDOMINO])),
      count: jest.fn(() => Promise.resolve(1)),
      create: jest.fn((args: any) =>
        Promise.resolve({ id: 'c1', ...args.data, createdAt: new Date(), updatedAt: new Date() }),
      ),
      update: jest.fn(() => Promise.resolve()),
    },
    user: {
      findUnique: jest.fn(() => Promise.resolve(null)),
      findMany: jest.fn(() => Promise.resolve([])),
      create: jest.fn((args: any) => Promise.resolve({ id: 'u1', ...args.data })),
      update: jest.fn(() => Promise.resolve()),
      findFirst: jest.fn(() => Promise.resolve({ email: 'admin@test.it' })),
    },
    unit: {
      findUnique: jest.fn(() => Promise.resolve(MOCK_UNIT)),
      findMany: jest.fn(() => Promise.resolve([MOCK_UNIT])),
      update: jest.fn(() => Promise.resolve()),
      updateMany: jest.fn(() => Promise.resolve()),
    },
    unitCondomino: {
      findFirst: jest.fn(() => Promise.resolve(null)),
      findMany: jest.fn(() => Promise.resolve([MOCK_UNIT_CONDOMINO])),
      count: jest.fn(() => Promise.resolve(0)),
      create: jest.fn((args: any) => Promise.resolve({ id: 'uc-new', ...args.data })),
      update: jest.fn(() => Promise.resolve({ id: 'uc-new' })),
      updateMany: jest.fn(() => Promise.resolve({ count: 0 })),
      deleteMany: jest.fn(() => Promise.resolve({ count: 0 })),
    },
    condominoIban: {
      findMany: jest.fn(() => Promise.resolve([])),
      createMany: jest.fn(() => Promise.resolve({ count: 0 })),
      deleteMany: jest.fn(() => Promise.resolve({ count: 0 })),
    },
    building: {
      findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
      findMany: jest.fn(() => Promise.resolve([MOCK_BUILDING])),
    },
    rate: {
      findMany: jest.fn(() => Promise.resolve([])),
      count: jest.fn(() => Promise.resolve(0)),
      aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: null, paidAmount: null } })),
    },
  };
  client.$transaction = jest.fn((fn: Function) =>
    fn({
      user: {
        update: jest.fn(() => Promise.resolve()),
        create: jest.fn((args: any) => Promise.resolve({ id: `u-${String(args.data.email)}`, ...args.data })),
      },
      condomino: {
        update: jest.fn(() => Promise.resolve()),
        create: jest.fn((args: any) => Promise.resolve({ id: `c-${String(args.data.userId)}`, ...args.data })),
      },
      unit: {
        update: jest.fn(() => Promise.resolve()),
        updateMany: jest.fn(() => Promise.resolve()),
      },
      unitCondomino: client.unitCondomino,
      condominoIban: {
        createMany: jest.fn(() => Promise.resolve({ count: 0 })),
        deleteMany: jest.fn(() => Promise.resolve({ count: 0 })),
      },
    }),
  );
  return { prisma: { client } };
}

describe('CondominiService', () => {
  let service: CondominiService;
  let mocks: ReturnType<typeof createMocks>;
  let emailQueue: { enqueue: jest.Mock };

  beforeEach(() => {
    mocks = createMocks();
    const config = { get: jest.fn(() => 'http://localhost:3001'), getOrThrow: jest.fn(() => 'http://localhost:3001') };
    emailQueue = { enqueue: jest.fn(() => Promise.resolve('job-1')) };
    service = new CondominiService(
      mocks.prisma as any,
      config as any,
      emailQueue as any,
      {
        assertLimit: jest.fn(() => Promise.resolve()),
      } as any,
    );
  });

  describe('list', () => {
    it('returns paginated results', async () => {
      const result = await service.list('st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
    });

    it('filters by buildingId', async () => {
      await service.list('st1', { buildingId: 'b1' });
      expect(mocks.prisma.client.condomino.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ buildingId: 'b1' }) }),
      );
    });

    it('resolves building name from the building for condomini without a unit', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([
        { ...MOCK_CONDOMINO, unitCondomini: [] },
      ]);
      const result = await service.list('st1', {});
      expect(result.data[0]?.hasUnit).toBe(false);
      expect(result.data[0]?.buildingName).toBe('Aurora');
    });
  });

  describe('create', () => {
    it('creates user and condomino and links unit', async () => {
      const dto = {
        firstName: 'Mario',
        lastName: 'Bianchi',
        email: 'mario@test.it',
        buildingId: 'b1',
        unitId: 'unit1',
      };
      const result = await service.create('st1', dto as any);
      expect(mocks.prisma.client.user.create).toHaveBeenCalled();
      expect(mocks.prisma.client.condomino.create).toHaveBeenCalled();
      expect(mocks.prisma.client.unitCondomino.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ unitId: 'unit1', condominoId: 'c1' }) }),
      );
      expect(result).toHaveProperty('id');
    });

    it('creates a condomino without a unit and skips the unit assignment', async () => {
      const dto = {
        firstName: 'Mario',
        lastName: 'Bianchi',
        email: 'nounit@test.it',
        buildingId: 'b1',
      };
      const result = await service.create('st1', dto as any);
      expect(mocks.prisma.client.user.create).toHaveBeenCalled();
      expect(mocks.prisma.client.condomino.create).toHaveBeenCalled();
      expect(mocks.prisma.client.unit.findUnique).not.toHaveBeenCalled();
      expect(mocks.prisma.client.unitCondomino.create).not.toHaveBeenCalled();
      expect(result).toHaveProperty('id');
    });

    it('throws ConflictException when the email is already condomino in the same building', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'existing',
        role: 'condomino',
        roles: ['condomino'],
        isActive: true,
        activationToken: null,
      });
      (mocks.prisma.client.condomino.findFirst as jest.Mock).mockResolvedValue({ id: 'dup-condomino' });
      await expect(
        service.create('st1', {
          firstName: 'A',
          lastName: 'B',
          email: 'dup@test.it',
          buildingId: 'b1',
          unitId: 'unit1',
        } as any),
      ).rejects.toThrow(ConflictException);
      expect(mocks.prisma.client.user.create).not.toHaveBeenCalled();
    });

    it('reuses an existing active account without creating a user or sending an activation invite', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'existing',
        role: 'admin',
        roles: ['admin'],
        isActive: true,
        activationToken: null,
      });
      (mocks.prisma.client.condomino.findFirst as jest.Mock).mockResolvedValue(null);
      await service.create('st1', {
        firstName: 'A',
        lastName: 'B',
        email: 'active@test.it',
        buildingId: 'b1',
        sendInvite: true,
      } as any);
      expect(mocks.prisma.client.user.create).not.toHaveBeenCalled();
      expect(mocks.prisma.client.condomino.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ userId: 'existing' }) }),
      );
      // roles[] enriched with condomino, primary role preserved
      expect(mocks.prisma.client.user.update).toHaveBeenCalledWith({
        where: { id: 'existing' },
        data: { roles: ['admin', 'condomino'] },
      });
      // active account gets the informational email, not the activation invite
      expect(emailQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({ subject: 'Sei stato aggiunto al condominio Aurora' }),
      );
    });

    it('reuses an inactive account and resends the activation invite', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'existing',
        role: 'condomino',
        roles: ['condomino'],
        isActive: false,
        activationToken: 'existing-token',
      });
      (mocks.prisma.client.condomino.findFirst as jest.Mock).mockResolvedValue(null);
      await service.create('st1', {
        firstName: 'A',
        lastName: 'B',
        email: 'pending@test.it',
        buildingId: 'b1',
        sendInvite: true,
      } as any);
      expect(mocks.prisma.client.user.create).not.toHaveBeenCalled();
      expect(emailQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({ subject: 'Invito CivicoZero - Aurora', templateSlug: 'condomino_invite' }),
      );
    });

    it('throws NotFoundException if building not in studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, studioId: 'other' });
      await expect(
        service.create('st1', {
          firstName: 'A',
          lastName: 'B',
          email: 'a@test.it',
          buildingId: 'b1',
          unitId: 'unit1',
        } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('links the unit via unitCondomino with the given titolo', async () => {
      await service.create('st1', {
        firstName: 'A',
        lastName: 'B',
        email: 'a@test.it',
        buildingId: 'b1',
        unitId: 'unit1',
        titolo: 'affittuario',
      } as any);
      expect(mocks.prisma.client.unitCondomino.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ unitId: 'unit1', titolo: 'affittuario' }),
        }),
      );
    });

    it('sends invite email when sendInvite is true', async () => {
      await service.create('st1', {
        firstName: 'Mario',
        lastName: 'Bianchi',
        email: 'mario@test.it',
        buildingId: 'b1',
        unitId: 'unit1',
        sendInvite: true,
      } as any);
      expect(emailQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'mario@test.it', subject: 'Invito CivicoZero - Aurora' }),
      );
    });
  });

  describe('get', () => {
    it('returns condomino detail with totalUnpaid', async () => {
      (mocks.prisma.client.rate.aggregate as jest.Mock).mockResolvedValue({
        _sum: { amount: 450, paidAmount: 200 },
      });
      const user = { id: 'u1', studioId: 'st1', role: 'admin' } as any;
      const result = await service.get('c1', user);
      expect(result.totalUnpaid).toBe(250);
    });

    it('never includes activationToken in response (SEC-03)', async () => {
      const user = { id: 'u1', studioId: 'st1', role: 'admin' } as any;
      const result = await service.get('c1', user);
      expect(result).not.toHaveProperty('activationToken');
    });

    it('throws ForbiddenException when condomino accesses another record', async () => {
      // membership lookup finds no condomino with this id owned by the user
      (mocks.prisma.client.condomino.findFirst as jest.Mock).mockResolvedValue(null);
      const user = { id: 'u2', studioId: 'st1', role: 'condomino' } as any;
      await expect(service.get('c1', user)).rejects.toThrow(ForbiddenException);
    });

    it('allows condomino to access own data', async () => {
      (mocks.prisma.client.condomino.findFirst as jest.Mock).mockResolvedValue({ id: 'c1', userId: 'u1' });
      const user = { id: 'u1', studioId: 'st1', role: 'condomino' } as any;
      const result = await service.get('c1', user);
      expect(result).toHaveProperty('id', 'c1');
      expect(mocks.prisma.client.condomino.findFirst).toHaveBeenCalledWith({ where: { id: 'c1', userId: 'u1' } });
    });
  });

  describe('getOwnIbans', () => {
    it('returns ibans of the condomino for the current building', async () => {
      (mocks.prisma.client.condominoIban.findMany as jest.Mock).mockResolvedValue([
        { id: 'iban1', iban: 'IT60X0542811101000000123456', label: 'Main' },
      ]);
      const user = { id: 'u1', role: 'condomino', currentBuildingId: 'b1' } as any;
      const result = await service.getOwnIbans(user);
      expect(result).toEqual([{ id: 'iban1', iban: 'IT60X0542811101000000123456', label: 'Main' }]);
      expect(mocks.prisma.client.condominoIban.findMany).toHaveBeenCalledWith({
        where: { condominoId: 'c1' },
        orderBy: { createdAt: 'asc' },
      });
    });

    it('returns empty when the user is not a condomino anywhere', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([]);
      const user = { id: 'u1', role: 'condomino', currentBuildingId: null } as any;
      expect(await service.getOwnIbans(user)).toEqual([]);
    });
  });

  describe('update', () => {
    it('updates user and condomino fields', async () => {
      await service.update('c1', 'st1', { firstName: 'Luigi', phone: '+39 333 111' } as any);
      expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('soft deletes condomino and user', async () => {
      await service.delete('c1', 'st1');
      expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.condomino.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.delete('c1', 'st1')).rejects.toThrow(NotFoundException);
    });

    it('throws Gone when condomino already deactivated', async () => {
      (mocks.prisma.client.condomino.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_CONDOMINO, isActive: false });
      await expect(service.delete('c1', 'st1')).rejects.toThrow(GoneException);
    });
  });

  describe('invite', () => {
    it('generates new activation token and sends email', async () => {
      await service.invite('c1', 'st1', { sendEmail: true } as any);
      expect(mocks.prisma.client.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ activationToken: expect.any(String) }) }),
      );
      expect(emailQueue.enqueue).toHaveBeenCalled();
    });

    it('returns qrCode when generateQr is true', async () => {
      const result = await service.invite('c1', 'st1', { sendEmail: false, generateQr: true } as any);
      expect(result.qrCode).toBeDefined();
    });
  });

  describe('getRates', () => {
    it('returns paginated rates', async () => {
      const user = { id: 'u1', studioId: 'st1', role: 'admin' } as any;
      const result = await service.getRates('c1', user, {});
      expect(result.data).toHaveLength(0);
      expect(result.meta).toHaveProperty('total', 0);
    });
  });

  describe('createBulk', () => {
    const baseDto = {
      buildingId: 'b1',
      items: [
        { firstName: 'Mario', lastName: 'Rossi', email: 'mario@test.it', unitNumber: '12A' },
        { firstName: 'Luigi', lastName: 'Verdi', email: 'luigi@test.it', unitNumber: '13B' },
      ],
    };

    beforeEach(() => {
      (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValue([
        { id: 'unit1', number: '12A', condominoId: null },
        { id: 'unit2', number: '13B', condominoId: null },
      ]);
      (mocks.prisma.client.user.findMany as jest.Mock).mockResolvedValue([]);
    });

    it('creates all items successfully when input is valid', async () => {
      const result = await service.createBulk('st1', baseDto as any);
      expect(result.totalProcessed).toBe(2);
      expect(result.totalCreated).toBe(2);
      expect(result.errors).toEqual([]);
      expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    });

    it('returns errors and creates nothing when emails duplicate in file', async () => {
      const dto = {
        buildingId: 'b1',
        items: [
          { firstName: 'A', lastName: 'B', email: 'dup@test.it', unitNumber: '12A' },
          { firstName: 'C', lastName: 'D', email: 'dup@test.it', unitNumber: '13B' },
        ],
      };
      const result = await service.createBulk('st1', dto as any);
      expect(result.totalCreated).toBe(0);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('duplicata');
      expect(mocks.prisma.client.$transaction).not.toHaveBeenCalled();
    });

    it('returns errors for missing required fields', async () => {
      const dto = {
        buildingId: 'b1',
        items: [{ firstName: '', lastName: 'X', email: 'a@b.it', unitNumber: '12A' }],
      };
      const result = await service.createBulk('st1', dto as any);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('obbligatori');
    });

    it('returns errors for invalid email format', async () => {
      const dto = {
        buildingId: 'b1',
        items: [{ firstName: 'A', lastName: 'B', email: 'not-an-email', unitNumber: '12A' }],
      };
      const result = await service.createBulk('st1', dto as any);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('Formato email');
    });

    it('returns errors when unit does not exist in building', async () => {
      const dto = {
        buildingId: 'b1',
        items: [{ firstName: 'A', lastName: 'B', email: 'a@b.it', unitNumber: '99Z' }],
      };
      const result = await service.createBulk('st1', dto as any);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('non trovata');
    });

    it('still imports when the unit is already linked to another condomino (n:m allows it)', async () => {
      // post n:m refactor a unit may host several condomini, so a unit already linked to
      // someone else is no longer a bulk-import error; prefetch only selects id/number.
      (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValue([{ id: 'unit1', number: '12A' }]);
      const dto = {
        buildingId: 'b1',
        items: [{ firstName: 'A', lastName: 'B', email: 'a@b.it', unitNumber: '12A' }],
      };
      const result = await service.createBulk('st1', dto as any);
      expect(result.errors).toEqual([]);
      expect(result.totalCreated).toBe(1);
      expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    });

    it('reuses an existing account when the email is not yet condomino in the building', async () => {
      (mocks.prisma.client.user.findMany as jest.Mock).mockResolvedValue([
        { id: 'u-existing', email: 'mario@test.it', role: 'admin', roles: ['admin'], isActive: true },
      ]);
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([]);
      const result = await service.createBulk('st1', baseDto as any);
      expect(result.errors).toEqual([]);
      expect(result.totalCreated).toBe(2);
    });

    it('returns an error when the existing user is already condomino in the building', async () => {
      (mocks.prisma.client.user.findMany as jest.Mock).mockResolvedValue([
        { id: 'u-existing', email: 'mario@test.it', role: 'condomino', roles: ['condomino'], isActive: true },
      ]);
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([{ userId: 'u-existing' }]);
      const result = await service.createBulk('st1', baseDto as any);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('presente');
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, studioId: 'other' });
      await expect(service.createBulk('st1', baseDto as any)).rejects.toThrow(NotFoundException);
    });

    it('sends invite emails when sendInvite is true', async () => {
      const dto = { ...baseDto, sendInvite: true };
      await service.createBulk('st1', dto as any);
      expect(emailQueue.enqueue).toHaveBeenCalledTimes(2);
    });
  });

  describe('findStale', () => {
    it('returns condomini with updatedAt older than threshold', async () => {
      const result = await service.findStale(60);
      expect(mocks.prisma.client.condomino.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ isActive: true }) }),
      );
      expect(result).toHaveLength(1);
    });
  });
});

// self-contained suite for the n:m unit assignment rules in update(), independent from the
// skipped legacy suite above (whose mocks predate the n:m refactor).
describe('CondominiService update unit assignments', () => {
  const NM_CONDOMINO = {
    id: 'c1',
    userId: 'u1',
    buildingId: 'b1',
    phone: null,
    codiceFiscale: null,
    dateOfBirth: null,
    placeOfBirth: null,
    residenza: null,
    isActive: true,
    sharingMethod: 'email',
    createdAt: new Date('2026-01-01'),
    user: { id: 'u1', firstName: 'Mario', lastName: 'Bianchi', email: 'mario@test.it', isActive: true },
    unitCondomini: [],
    ibans: [],
  };

  function setup(existingProprietario: unknown) {
    const tx = {
      user: { update: jest.fn(() => Promise.resolve()) },
      condomino: { update: jest.fn(() => Promise.resolve()) },
      unitCondomino: {
        deleteMany: jest.fn(() => Promise.resolve()),
        findFirst: jest.fn(() => Promise.resolve(existingProprietario)),
        findMany: jest.fn(() => Promise.resolve([])),
        count: jest.fn(() => Promise.resolve(0)),
        create: jest.fn(() => Promise.resolve()),
        update: jest.fn(() => Promise.resolve()),
        updateMany: jest.fn(() => Promise.resolve({ count: 0 })),
      },
    };
    const prisma = {
      client: {
        condomino: { findUnique: jest.fn(() => Promise.resolve(NM_CONDOMINO)) },
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        rate: { aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: null, paidAmount: null } })) },
        $transaction: jest.fn((fn: Function) => fn(tx)),
      },
    };
    const config = { getOrThrow: jest.fn(() => 'http://localhost:3001') };
    const service = new CondominiService(
      prisma as any,
      config as any,
      { enqueue: jest.fn() } as any,
      { assertLimit: jest.fn() } as any,
    );
    return { service, tx };
  }

  it('blocks a second proprietario on a unit already owned by another condomino', async () => {
    const { service, tx } = setup({ id: 'existing-link', condominoId: 'c-other' });
    await expect(
      service.update('c1', 'st1', { unitAssignments: [{ unitId: 'unit1', titolo: 'proprietario' }] } as any),
    ).rejects.toThrow(ConflictException);
    expect(tx.unitCondomino.create).not.toHaveBeenCalled();
  });

  it('allows assigning a non-proprietario titolo even if the unit has another proprietario', async () => {
    const { service, tx } = setup({ id: 'existing-link', condominoId: 'c-other' });
    await service.update('c1', 'st1', { unitAssignments: [{ unitId: 'unit1', titolo: 'affittuario' }] } as any);
    expect(tx.unitCondomino.findFirst).not.toHaveBeenCalled();
    expect(tx.unitCondomino.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ unitId: 'unit1', titolo: 'affittuario' }) }),
    );
  });

  it('allows assigning a proprietario when the unit has no existing proprietario', async () => {
    const { service, tx } = setup(null);
    await service.update('c1', 'st1', { unitAssignments: [{ unitId: 'unit1', titolo: 'proprietario' }] } as any);
    expect(tx.unitCondomino.findFirst).toHaveBeenCalled();
    expect(tx.unitCondomino.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ unitId: 'unit1', titolo: 'proprietario' }) }),
    );
  });
});
