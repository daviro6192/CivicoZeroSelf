import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { BuildingsService } from '../buildings.service';

const MOCK_BUILDING = {
  id: 'b1',
  name: 'Condominio Aurora',
  address: 'Via Roma 15',
  city: 'Milano',
  cap: '20100',
  cf: null,
  iban: null,
  floors: 5,
  unitsCount: 20,
  elevator: true,
  heating: 'centralizzato',
  yearBuilt: 1985,
  fiscalYearStartMonth: 1,
  lateInterestRate: { toNumber: () => 2.0 } as any,
  balance: { toNumber: () => 15420.5 } as any,
  reserveFund: { toNumber: () => 3200.0 } as any,
  delinquencyTotal: { toNumber: () => 0 } as any,
  isActive: true,
  studioId: 'st1',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

const MOCK_STUDIO = {
  id: 'st1',
  plan: { maxBuildings: 3 },
};

function createMocks() {
  return {
    prisma: {
      client: {
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
          findMany: jest.fn(() => Promise.resolve([MOCK_BUILDING])),
          count: jest.fn(() => Promise.resolve(1)),
          create: jest.fn((args: any) =>
            Promise.resolve({ ...MOCK_BUILDING, ...args.data, createdAt: new Date(), updatedAt: new Date() }),
          ),
          update: jest.fn((args: any) => Promise.resolve({ ...MOCK_BUILDING, ...args.data })),
        },
        balanceSheet: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
        studio: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_STUDIO)),
        },
        entityViewState: {
          findMany: jest.fn(() => Promise.resolve([])),
          upsert: jest.fn(() => Promise.resolve({})),
        },
        rate: { count: jest.fn(() => Promise.resolve(2)) },
        ticket: { count: jest.fn(() => Promise.resolve(1)) },
        maintenance: { count: jest.fn(() => Promise.resolve(0)) },
        transaction: { groupBy: jest.fn(() => Promise.resolve([])) },
        unit: { groupBy: jest.fn(() => Promise.resolve([])) },
      },
    },
  };
}

describe('BuildingsService', () => {
  let service: BuildingsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new BuildingsService(mocks.prisma as any);
  });

  describe('list', () => {
    it('returns paginated results', async () => {
      const result = await service.list('st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
      expect(result.data[0]).toHaveProperty('isActive', true);
    });

    it('defaults to active buildings filtered by studioId', async () => {
      await service.list('st1', {});
      expect(mocks.prisma.client.building.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isActive: true, studioId: 'st1' }),
        }),
      );
    });

    it('filters by archived status when requested', async () => {
      await service.list('st1', { status: 'archived' });
      expect(mocks.prisma.client.building.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isActive: false, studioId: 'st1' }),
        }),
      );
    });

    it('filters by city', async () => {
      await service.list('st1', { city: 'Milano' });
      expect(mocks.prisma.client.building.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ city: { contains: 'Milano', mode: 'insensitive' } }),
        }),
      );
    });

    it('returns notification count when userId is provided', async () => {
      const result = await service.list('st1', {}, 'u1');
      expect(result.data[0]).toHaveProperty('notificationCount', 3);
    });

    it('counts since lastViewedAt when view state exists', async () => {
      mocks.prisma.client.entityViewState.findMany.mockResolvedValueOnce([
        { entityId: 'b1', lastViewedAt: new Date('2026-04-01') },
      ] as never);
      await service.list('st1', {}, 'u1');
      expect(mocks.prisma.client.rate.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ createdAt: { gt: new Date('2026-04-01') } }),
        }),
      );
    });

    it('filters by search on name address and city', async () => {
      await service.list('st1', { search: 'Aurora' } as any);
      expect(mocks.prisma.client.building.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { name: { contains: 'Aurora', mode: 'insensitive' } },
              { address: { contains: 'Aurora', mode: 'insensitive' } },
              { city: { contains: 'Aurora', mode: 'insensitive' } },
            ],
          }),
        }),
      );
    });
  });

  describe('get', () => {
    it('returns building detail', async () => {
      const result = await service.get('b1', 'st1');
      expect(result).toHaveProperty('id', 'b1');
    });

    it('throws NotFoundException for wrong studio', async () => {
      await expect(service.get('b1', 'other-studio')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when not found', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.get('b1', 'st1')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for inactive building', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, isActive: false });
      await expect(service.get('b1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates building with studioId', async () => {
      const dto = {
        name: 'Aurora',
        address: 'Via Roma 1',
        city: 'Milano',
        cap: '20100',
        floors: 5,
        unitsCount: 10,
        elevator: true,
        heating: 'centralizzato',
      };
      const result = await service.create('st1', dto as any);
      expect(mocks.prisma.client.building.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ studioId: 'st1', name: 'Aurora' }) }),
      );
      expect(result).toHaveProperty('id');
    });

    it('throws ForbiddenException when plan limit reached', async () => {
      (mocks.prisma.client.building.count as jest.Mock).mockResolvedValue(3);
      const dto = {
        name: 'New',
        address: 'x',
        city: 'x',
        cap: '00000',
        floors: 1,
        unitsCount: 1,
        elevator: false,
        heating: 'autonomo',
      };
      await expect(service.create('st1', dto as any)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('update', () => {
    it('updates building fields', async () => {
      const result = await service.update('b1', 'st1', { name: 'Updated' } as any);
      expect(mocks.prisma.client.building.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'b1' }, data: { name: 'Updated' } }),
      );
      expect(result).toHaveProperty('id');
    });

    it('throws NotFoundException for wrong studio', async () => {
      await expect(service.update('b1', 'other', { name: 'X' } as any)).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('soft deletes building', async () => {
      await service.delete('b1', 'st1');
      expect(mocks.prisma.client.building.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'b1' }, data: { isActive: false } }),
      );
    });

    it('throws NotFoundException for nonexistent building', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.delete('b1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getBudgetComparison', () => {
    it('merges preventivo and consuntivo line items by category', async () => {
      (mocks.prisma.client.balanceSheet.findMany as jest.Mock).mockResolvedValue([
        {
          type: 'preventivo',
          total: 10000,
          lines: [
            { category: 'Pulizie', amount: 5000 },
            { category: 'Ascensore', amount: 5000 },
          ],
        },
        {
          type: 'consuntivo',
          total: 10500,
          lines: [
            { category: 'Pulizie', amount: 5200 },
            { category: 'Ascensore', amount: 5300 },
          ],
        },
      ]);

      const result = await service.getBudgetComparison('b1', 'st1', 2026);

      expect(result.buildingId).toBe('b1');
      expect(result.year).toBe(2026);
      expect(result.totalBudgeted).toBe(10000);
      expect(result.totalActual).toBe(10500);
      expect(result.totalDifference).toBe(500);
      expect(result.lines).toHaveLength(2);
      expect(result.lines).toEqual([
        { category: 'Ascensore', budgeted: 5000, actual: 5300, difference: 300, suppliers: [] },
        { category: 'Pulizie', budgeted: 5000, actual: 5200, difference: 200, suppliers: [] },
      ]);
    });

    it('fills missing categories with zero for budgeted or actual', async () => {
      (mocks.prisma.client.balanceSheet.findMany as jest.Mock).mockResolvedValue([
        {
          type: 'preventivo',
          total: 1000,
          lines: [{ category: 'Pulizie', amount: 1000 }],
        },
        {
          type: 'consuntivo',
          total: 500,
          lines: [{ category: 'Manutenzione', amount: 500 }],
        },
      ]);

      const result = await service.getBudgetComparison('b1', 'st1', 2026);

      expect(result.lines).toEqual([
        { category: 'Manutenzione', budgeted: 0, actual: 500, difference: 500, suppliers: [] },
        { category: 'Pulizie', budgeted: 1000, actual: 0, difference: -1000, suppliers: [] },
      ]);
    });

    it('exposes unique suppliers per category across preventivo and consuntivo', async () => {
      (mocks.prisma.client.balanceSheet.findMany as jest.Mock).mockResolvedValue([
        {
          type: 'preventivo',
          total: 8000,
          lines: [
            { category: 'Pulizie', amount: 5000, supplierId: 's1', supplier: { id: 's1', company: 'Pulizie Bianchi' } },
            {
              category: 'Ascensore',
              amount: 3000,
              supplierId: 's2',
              supplier: { id: 's2', company: 'Ascensori Verdi' },
            },
          ],
        },
        {
          type: 'consuntivo',
          total: 8200,
          lines: [
            { category: 'Pulizie', amount: 2600, supplierId: 's1', supplier: { id: 's1', company: 'Pulizie Bianchi' } },
            { category: 'Pulizie', amount: 2600, supplierId: 's3', supplier: { id: 's3', company: 'Pulizie Neri' } },
            {
              category: 'Ascensore',
              amount: 3000,
              supplierId: 's2',
              supplier: { id: 's2', company: 'Ascensori Verdi' },
            },
          ],
        },
      ]);

      const result = await service.getBudgetComparison('b1', 'st1', 2026);

      const ascensore = result.lines.find((l) => l.category === 'Ascensore');
      const pulizie = result.lines.find((l) => l.category === 'Pulizie');
      expect(ascensore?.suppliers).toEqual([{ id: 's2', name: 'Ascensori Verdi' }]);
      expect(pulizie?.suppliers).toEqual([
        { id: 's1', name: 'Pulizie Bianchi' },
        { id: 's3', name: 'Pulizie Neri' },
      ]);
      expect(pulizie?.actual).toBe(5200);
    });

    it('returns empty lines and zero totals when no balance sheets exist', async () => {
      (mocks.prisma.client.balanceSheet.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getBudgetComparison('b1', 'st1', 2026);

      expect(result.lines).toEqual([]);
      expect(result.totalBudgeted).toBe(0);
      expect(result.totalActual).toBe(0);
      expect(result.totalDifference).toBe(0);
    });

    it('throws NotFoundException for wrong studio', async () => {
      await expect(service.getBudgetComparison('b1', 'other', 2026)).rejects.toThrow(NotFoundException);
    });

    it('does not double-count actual when category has both balance line and transactions', async () => {
      (mocks.prisma.client.balanceSheet.findMany as jest.Mock).mockResolvedValue([
        {
          type: 'consuntivo',
          total: 1000,
          lines: [{ category: 'Pulizie', amount: 1000 }],
        },
      ]);
      (mocks.prisma.client.transaction.groupBy as jest.Mock).mockResolvedValue([
        { category: 'Pulizie', _sum: { amount: 1000 } },
      ]);

      const result = await service.getBudgetComparison('b1', 'st1', 2026);

      const pulizie = result.lines.find((l) => l.category === 'Pulizie');
      expect(pulizie?.actual).toBe(1000);
    });

    it('falls back to transactions when no balance line for category', async () => {
      (mocks.prisma.client.balanceSheet.findMany as jest.Mock).mockResolvedValue([]);
      (mocks.prisma.client.transaction.groupBy as jest.Mock).mockResolvedValue([
        { category: 'Ascensore', _sum: { amount: 750 } },
      ]);

      const result = await service.getBudgetComparison('b1', 'st1', 2026);

      const ascensore = result.lines.find((l) => l.category === 'Ascensore');
      expect(ascensore?.actual).toBe(750);
    });
  });
});
