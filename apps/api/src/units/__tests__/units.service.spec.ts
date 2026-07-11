jest.mock('bcrypt', () => ({
  hash: jest.fn(() => Promise.resolve('hashed')),
}));

import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { UnitsService } from '../units.service';

const MOCK_BUILDING = {
  id: 'b1',
  studioId: 'st1',
  isActive: true,
  unitsCount: 10,
  revisoreObbligatorio: false,
};

const MOCK_UNIT = {
  id: 'u1',
  buildingId: 'b1',
  floor: 1,
  number: '1A',
  type: 'appartamento',
  sqm: { toNumber: () => 85.5 } as any,
  millesimi: { toNumber: () => 50.0 } as any,
  foglio: '125',
  particella: '340',
  subalterno: '5',
  categoriaCatastale: 'A/2',
  renditaCatastale: { toNumber: () => 750.0 } as any,
  unitCondomini: [],
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

const MOCK_UNIT_WITH_BUILDING = {
  ...MOCK_UNIT,
  building: { studioId: 'st1', isActive: true },
};

function createMocks() {
  const client: any = {
    building: {
      findUnique: jest.fn(() => Promise.resolve({ ...MOCK_BUILDING, name: 'Condominio Aurora' })),
      update: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
    },
    unit: {
      findUnique: jest.fn(() => Promise.resolve(MOCK_UNIT_WITH_BUILDING)),
      findMany: jest.fn(() => Promise.resolve([MOCK_UNIT])),
      count: jest.fn(() => Promise.resolve(1)),
      create: jest.fn((args: any) =>
        Promise.resolve({
          ...MOCK_UNIT,
          ...args.data,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
      update: jest.fn((args: any) => Promise.resolve({ ...MOCK_UNIT, ...args.data })),
      delete: jest.fn(() => Promise.resolve()),
      aggregate: jest.fn(() => Promise.resolve({ _sum: { millesimi: 1000 } })),
    },
    condomino: {
      findUnique: jest.fn(() =>
        Promise.resolve({
          id: 'c-new',
          buildingId: 'b1',
          user: { firstName: 'New', lastName: 'Owner', email: 'new@example.com' },
        }),
      ),
      create: jest.fn(() => Promise.resolve({ id: 'c-new' })),
    },
    user: {
      findUnique: jest.fn(() => Promise.resolve(null)),
      create: jest.fn(() => Promise.resolve({ id: 'user-new' })),
    },
    unitCondomino: {
      findUnique: jest.fn(() => Promise.resolve(null)),
      findFirst: jest.fn(() => Promise.resolve(null)),
      findMany: jest.fn(() => Promise.resolve([])),
      count: jest.fn(() => Promise.resolve(0)),
      create: jest.fn(() => Promise.resolve({ id: 'uc-1' })),
      update: jest.fn(() => Promise.resolve({ id: 'uc-1' })),
      updateMany: jest.fn(() => Promise.resolve({ count: 0 })),
      delete: jest.fn(() => Promise.resolve()),
    },
  };
  client.$transaction = jest.fn(async (cb: any) => cb(client));
  return { prisma: { client } };
}

describe('UnitsService', () => {
  let service: UnitsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new UnitsService(
      mocks.prisma as any,
      {
        assertLimit: jest.fn(() => Promise.resolve()),
      } as any,
    );
  });

  describe('list', () => {
    it('returns paginated results with millesimal info', async () => {
      const result = await service.list('st1', { buildingId: 'b1' } as any);
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
      expect(result.millesimalTotal).toBe(1000);
      expect(result.millesimalWarning).toBe(false);
    });

    it('returns millesimalWarning true when sum is not 1000', async () => {
      (mocks.prisma.client.unit.aggregate as jest.Mock).mockResolvedValue({
        _sum: { millesimi: 800 },
      });
      const result = await service.list('st1', { buildingId: 'b1' } as any);
      expect(result.millesimalWarning).toBe(true);
      expect(result.millesimalTotal).toBe(800);
    });

    it('throws NotFoundException for building of another studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, studioId: 'other' });
      await expect(service.list('st1', { buildingId: 'b1' } as any)).rejects.toThrow(NotFoundException);
    });

    it('filters by type', async () => {
      await service.list('st1', { buildingId: 'b1', type: 'box_auto' } as any);
      expect(mocks.prisma.client.unit.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ type: 'box_auto' }) }),
      );
    });

    it('filters by floor', async () => {
      await service.list('st1', { buildingId: 'b1', floor: 2 } as any);
      expect(mocks.prisma.client.unit.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ floor: 2 }) }),
      );
    });
  });

  describe('get', () => {
    it('returns unit detail', async () => {
      const result = await service.get('u1', 'st1');
      expect(result).toHaveProperty('id', 'u1');
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.unit.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_UNIT_WITH_BUILDING,
        building: { studioId: 'other', isActive: true },
      });
      await expect(service.get('u1', 'st1')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when not found', async () => {
      (mocks.prisma.client.unit.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.get('u1', 'st1')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when building is inactive', async () => {
      (mocks.prisma.client.unit.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_UNIT_WITH_BUILDING,
        building: { studioId: 'st1', isActive: false },
      });
      await expect(service.get('u1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates unit for building', async () => {
      (mocks.prisma.client.unit.findUnique as jest.Mock).mockResolvedValueOnce(null);
      (mocks.prisma.client.unit.findUnique as jest.Mock).mockResolvedValueOnce(MOCK_UNIT_WITH_BUILDING);
      const dto = { floor: 1, number: '1A', type: 'appartamento', sqm: 85, millesimi: 50 };
      const result = await service.create('b1', 'st1', dto as any);
      expect(mocks.prisma.client.unit.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ buildingId: 'b1', number: '1A' }) }),
      );
      expect(result).toHaveProperty('id');
    });

    it('throws ConflictException for duplicate number', async () => {
      const dto = { floor: 1, number: '1A', type: 'appartamento', sqm: 85, millesimi: 50 };
      await expect(service.create('b1', 'st1', dto as any)).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException for building of another studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, studioId: 'other' });
      const dto = { floor: 1, number: '2B', type: 'appartamento', sqm: 85, millesimi: 50 };
      await expect(service.create('b1', 'st1', dto as any)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates unit fields', async () => {
      const result = await service.update('u1', 'st1', { floor: 2 } as any);
      expect(mocks.prisma.client.unit.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'u1' }, data: { floor: 2 } }),
      );
      expect(result).toHaveProperty('id');
    });

    it('checks unique number when number changes', async () => {
      (mocks.prisma.client.unit.findUnique as jest.Mock)
        .mockResolvedValueOnce(MOCK_UNIT_WITH_BUILDING)
        .mockResolvedValueOnce({ id: 'other' });
      await expect(service.update('u1', 'st1', { number: '2B' } as any)).rejects.toThrow(ConflictException);
    });
  });

  describe('delete', () => {
    it('hard deletes unit', async () => {
      await service.delete('u1', 'st1');
      expect(mocks.prisma.client.unit.delete).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'u1' } }));
    });

    it('throws NotFoundException for nonexistent unit', async () => {
      (mocks.prisma.client.unit.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.delete('u1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('addCondomino', () => {
    it('attaches an existing condomino to a unit', async () => {
      await service.addCondomino('u1', 'st1', { condominoId: 'c-new', titolo: 'proprietario' } as any);
      expect(mocks.prisma.client.unitCondomino.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ unitId: 'u1', condominoId: 'c-new', titolo: 'proprietario' }),
        }),
      );
    });

    it('rejects duplicate titolare on same unit', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce({ id: 'uc-existing' });
      await expect(
        service.addCondomino('u1', 'st1', { condominoId: 'c-new', titolo: 'proprietario' } as any),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects condomino from another building', async () => {
      (mocks.prisma.client.condomino.findUnique as jest.Mock).mockResolvedValueOnce({ id: 'c-x', buildingId: 'b9' });
      await expect(
        service.addCondomino('u1', 'st1', { condominoId: 'c-x', titolo: 'proprietario' } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates condomino inline when newCondomino is provided', async () => {
      await service.addCondomino('u1', 'st1', {
        newCondomino: { firstName: 'Mario', lastName: 'Bianchi', email: 'mario@example.com' },
        titolo: 'affittuario',
      } as any);
      expect(mocks.prisma.client.user.create).toHaveBeenCalled();
      expect(mocks.prisma.client.condomino.create).toHaveBeenCalled();
      expect(mocks.prisma.client.unitCondomino.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ titolo: 'affittuario' }) }),
      );
    });

    it('rejects a second proprietario on the same unit', async () => {
      (mocks.prisma.client.unitCondomino.findFirst as jest.Mock).mockResolvedValueOnce({
        id: 'uc-existing-owner',
      });
      await expect(
        service.addCondomino('u1', 'st1', { condominoId: 'c-new', titolo: 'proprietario' } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateCondominoTitolo', () => {
    it('changes the titolo on an existing assignment and clears main when leaving the group', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'uc-1',
        titolo: 'proprietario',
        isMain: true,
      });
      await service.updateCondominoTitolo('u1', 'c-new', 'st1', { titolo: 'usufruttuario' } as any);
      expect(mocks.prisma.client.unitCondomino.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { titolo: 'usufruttuario', isMain: false } }),
      );
    });

    it('keeps the main flag when the titolo stays in the same group', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'uc-1',
        titolo: 'proprietario',
        isMain: true,
      });
      (mocks.prisma.client.unitCondomino.findFirst as jest.Mock).mockResolvedValueOnce(null);
      await service.updateCondominoTitolo('u1', 'c-new', 'st1', { titolo: 'comproprietario' } as any);
      expect(mocks.prisma.client.unitCondomino.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { titolo: 'comproprietario', isMain: true } }),
      );
    });

    it('transfers the main flag when isMain is requested', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'uc-1',
        titolo: 'comproprietario',
        isMain: false,
      });
      (mocks.prisma.client.unitCondomino.count as jest.Mock).mockResolvedValueOnce(2);
      await service.updateCondominoTitolo('u1', 'c-new', 'st1', { isMain: true } as any);
      expect(mocks.prisma.client.unitCondomino.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: { isMain: false } }),
      );
      expect(mocks.prisma.client.unitCondomino.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { titolo: 'comproprietario', isMain: true } }),
      );
    });

    it('rejects unsetting the main flag directly', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'uc-1',
        titolo: 'proprietario',
        isMain: true,
      });
      await expect(service.updateCondominoTitolo('u1', 'c-new', 'st1', { isMain: false } as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws NotFoundException when assignment is missing', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce(null);
      await expect(
        service.updateCondominoTitolo('u1', 'c-new', 'st1', { titolo: 'proprietario' } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects switching to proprietario when another proprietario already exists', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce({ id: 'uc-1' });
      (mocks.prisma.client.unitCondomino.findFirst as jest.Mock).mockResolvedValueOnce({ id: 'uc-other-owner' });
      await expect(
        service.updateCondominoTitolo('u1', 'c-new', 'st1', { titolo: 'proprietario' } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('removeCondomino', () => {
    it('deletes the assignment row', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce({ id: 'uc-1' });
      await service.removeCondomino('u1', 'c-new', 'st1');
      expect(mocks.prisma.client.unitCondomino.delete).toHaveBeenCalled();
    });

    it('throws NotFoundException when assignment is missing', async () => {
      (mocks.prisma.client.unitCondomino.findUnique as jest.Mock).mockResolvedValueOnce(null);
      await expect(service.removeCondomino('u1', 'c-new', 'st1')).rejects.toThrow(NotFoundException);
    });
  });
});
