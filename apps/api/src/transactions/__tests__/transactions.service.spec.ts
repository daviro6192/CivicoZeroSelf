import { NotFoundException } from '@nestjs/common';
import { TransactionsService } from '../transactions.service';

const STUDIO_ID = 'st1';
const BUILDING_ID = 'b1';

const MOCK_BUILDING = {
  id: BUILDING_ID,
  name: 'Condominio Aurora',
  studioId: STUDIO_ID,
  fiscalYearStartMonth: 1,
};

const MOCK_TRANSACTION = {
  id: 't1',
  date: new Date('2026-03-15'),
  description: 'Pulizia scale marzo',
  amount: { toNumber: () => 250 } as any,
  type: 'uscita',
  category: 'pulizie',
  source: 'supplier',
  buildingId: BUILDING_ID,
  building: { id: BUILDING_ID, name: 'Condominio Aurora', studioId: STUDIO_ID },
  supplierId: 's1',
  supplier: { id: 's1', company: 'Pulizie Bianchi Srl' },
  condominoId: null,
  maintenanceId: null,
  rateId: null,
  netAmount: { toNumber: () => 204.92 } as any,
  vatRate: { toNumber: () => 22 } as any,
  vatAmount: { toNumber: () => 45.08 } as any,
  paymentDueDate: null,
  paidAt: null,
  fiscalYear: 2026,
  attachments: [],
  isActive: true,
  createdAt: new Date('2026-03-15'),
};

function createMocks() {
  return {
    prisma: {
      client: {
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        transaction: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_TRANSACTION)),
          findMany: jest.fn(() => Promise.resolve([])),
          count: jest.fn(() => Promise.resolve(0)),
          create: jest.fn((args: any) => Promise.resolve({ ...MOCK_TRANSACTION, ...args.data, createdAt: new Date() })),
          update: jest.fn((args: any) => Promise.resolve({ ...MOCK_TRANSACTION, ...args.data })),
          aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: null } })),
        },
        rate: {
          aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: null, paidAmount: null } })),
        },
        balanceSheet: {
          findFirst: jest.fn(() => Promise.resolve(null)),
          findUnique: jest.fn(() => Promise.resolve(null)),
        },
        supplier: {
          findUnique: jest.fn(() => Promise.resolve(null)),
        },
        document: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
        transactionAttachment: {
          createMany: jest.fn(() => Promise.resolve({ count: 0 })),
        },
      },
    },
  };
}

describe('TransactionsService', () => {
  let service: TransactionsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new TransactionsService(mocks.prisma as any);
  });

  describe('create', () => {
    const baseDto = {
      date: '2026-03-15',
      description: 'Pulizia scale marzo',
      amount: 250,
      type: 'uscita' as const,
      category: 'pulizie',
      source: 'supplier' as const,
      buildingId: BUILDING_ID,
    };

    it('creates transaction successfully when no duplicates', async () => {
      const result = await service.create(STUDIO_ID, 'user-1', baseDto as any);
      expect(result.transaction).toBeDefined();
      expect(result.warning).toBeUndefined();
      expect(mocks.prisma.client.transaction.create).toHaveBeenCalled();
    });

    it('attaches documents when attachmentIds provided', async () => {
      (mocks.prisma.client.document.findMany as jest.Mock).mockResolvedValueOnce([{ id: 'doc-1' }, { id: 'doc-2' }]);
      const dto = { ...baseDto, attachmentIds: ['doc-1', 'doc-2'] };
      await service.create(STUDIO_ID, 'user-1', dto as any);
      expect(mocks.prisma.client.transactionAttachment.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: [
            { transactionId: expect.any(String), documentId: 'doc-1', addedById: 'user-1' },
            { transactionId: expect.any(String), documentId: 'doc-2', addedById: 'user-1' },
          ],
          skipDuplicates: true,
        }),
      );
    });

    it('calculates vatAmount from netAmount and vatRate', async () => {
      const dto = { ...baseDto, netAmount: 200, vatRate: 22 };
      await service.create(STUDIO_ID, 'user-1', dto as any);
      expect(mocks.prisma.client.transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ vatAmount: 44 }),
        }),
      );
    });

    it('does not set vatAmount when netAmount is missing', async () => {
      const dto = { ...baseDto, vatRate: 22 };
      await service.create(STUDIO_ID, 'user-1', dto as any);
      expect(mocks.prisma.client.transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ vatAmount: undefined }),
        }),
      );
    });

    it('throws NotFoundException for building from another studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_BUILDING,
        studioId: 'other',
      });
      await expect(service.create(STUDIO_ID, 'user-1', baseDto as any)).rejects.toThrow(NotFoundException);
    });
  });

  describe('deduplication', () => {
    const baseDto = {
      date: '2026-03-15',
      description: 'Pulizia scale marzo',
      amount: 250,
      type: 'uscita' as const,
      category: 'pulizie',
      source: 'supplier' as const,
      buildingId: BUILDING_ID,
    };

    it('returns warning and duplicates when duplicate found', async () => {
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([MOCK_TRANSACTION]);
      const result = await service.create(STUDIO_ID, 'user-1', baseDto as any);
      expect(result.warning).toContain('duplicate');
      expect(result.duplicates).toHaveLength(1);
      expect(result.transaction).toBeUndefined();
      expect(mocks.prisma.client.transaction.create).not.toHaveBeenCalled();
    });

    it('skips dedup check when forceCreate is true', async () => {
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([MOCK_TRANSACTION]);
      const dto = { ...baseDto, forceCreate: true };
      const result = await service.create(STUDIO_ID, 'user-1', dto as any);
      expect(result.transaction).toBeDefined();
      expect(result.warning).toBeUndefined();
      expect(mocks.prisma.client.transaction.create).toHaveBeenCalled();
    });

    it('proceeds when no duplicates found', async () => {
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([]);
      const result = await service.create(STUDIO_ID, 'user-1', baseDto as any);
      expect(result.transaction).toBeDefined();
      expect(result.warning).toBeUndefined();
    });

    it('defaults fiscalYear to the calendar year when building uses january start', async () => {
      await service.create(STUDIO_ID, 'user-1', baseDto as any);
      expect(mocks.prisma.client.transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ fiscalYear: 2026 }) }),
      );
    });

    it('shifts fiscalYear when transaction falls before the building fiscalYearStartMonth', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_BUILDING,
        fiscalYearStartMonth: 7,
      });
      const dto = { ...baseDto, date: '2026-03-15' };
      await service.create(STUDIO_ID, 'user-1', dto as any);
      expect(mocks.prisma.client.transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ fiscalYear: 2025 }) }),
      );
    });

    it('uses fiscalYear override from dto when provided', async () => {
      const dto = { ...baseDto, fiscalYear: 2024 };
      await service.create(STUDIO_ID, 'user-1', dto as any);
      expect(mocks.prisma.client.transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ fiscalYear: 2024 }) }),
      );
    });
  });

  describe('getBalance', () => {
    it('calculates balance from income and expenses', async () => {
      const aggregateMock = mocks.prisma.client.transaction.aggregate as jest.Mock;
      aggregateMock
        .mockResolvedValueOnce({ _sum: { amount: 10000 } })
        .mockResolvedValueOnce({ _sum: { amount: 7500 } });

      const result = await service.getBalance(STUDIO_ID, BUILDING_ID);
      expect(result.buildingId).toBe(BUILDING_ID);
      expect(result.totalIncome).toBe(10000);
      expect(result.totalExpenses).toBe(7500);
      expect(result.balance).toBe(2500);
    });

    it('returns zero balance when no transactions', async () => {
      const result = await service.getBalance(STUDIO_ID, BUILDING_ID);
      expect(result.totalIncome).toBe(0);
      expect(result.totalExpenses).toBe(0);
      expect(result.balance).toBe(0);
    });

    it('derives the balance only from active transactions so deletions are reflected', async () => {
      const aggregateMock = mocks.prisma.client.transaction.aggregate as jest.Mock;
      aggregateMock.mockResolvedValueOnce({ _sum: { amount: 5000 } }).mockResolvedValueOnce({ _sum: { amount: 2000 } });

      const result = await service.getBalance(STUDIO_ID, BUILDING_ID);

      expect(result.balance).toBe(3000);
      const whereClauses = aggregateMock.mock.calls.map((c) => c[0].where);
      expect(whereClauses).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: 'entrata', isActive: true }),
          expect.objectContaining({ type: 'uscita', isActive: true }),
        ]),
      );
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_BUILDING,
        studioId: 'other',
      });
      await expect(service.getBalance(STUDIO_ID, BUILDING_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getReserveFundStatus', () => {
    it('returns compliant when no consuntivo exists', async () => {
      const result = await service.getReserveFundStatus(STUDIO_ID, BUILDING_ID);
      expect(result.isCompliant).toBe(true);
      expect(result.reserveFundMinimum).toBe(0);
      expect(result.lastConsuntivoYear).toBeUndefined();
    });

    it('returns compliant when reserve fund actual >= 5% of consuntivo', async () => {
      (mocks.prisma.client.balanceSheet.findFirst as jest.Mock).mockResolvedValue({
        total: 48000,
        year: 2025,
        type: 'consuntivo',
        lines: [{ category: 'fondo_riserva', amount: 3000 }],
      });
      const aggregateMock = mocks.prisma.client.transaction.aggregate as jest.Mock;
      aggregateMock
        .mockResolvedValueOnce({ _sum: { amount: 50000 } })
        .mockResolvedValueOnce({ _sum: { amount: 45000 } });

      const result = await service.getReserveFundStatus(STUDIO_ID, BUILDING_ID);
      expect(result.isCompliant).toBe(true);
      expect(result.reserveFundMinimum).toBe(2400);
      expect(result.reserveFundActual).toBe(3000);
      expect(result.balance).toBe(5000);
      expect(result.lastConsuntivoYear).toBe(2025);
    });

    it('returns non-compliant when reserve fund actual < 5% of consuntivo', async () => {
      (mocks.prisma.client.balanceSheet.findFirst as jest.Mock).mockResolvedValue({
        total: 100000,
        year: 2025,
        type: 'consuntivo',
        lines: [{ category: 'fondo_riserva', amount: 2000 }],
      });
      const aggregateMock = mocks.prisma.client.transaction.aggregate as jest.Mock;
      aggregateMock
        .mockResolvedValueOnce({ _sum: { amount: 10000 } })
        .mockResolvedValueOnce({ _sum: { amount: 8000 } });

      const result = await service.getReserveFundStatus(STUDIO_ID, BUILDING_ID);
      expect(result.isCompliant).toBe(false);
      expect(result.reserveFundMinimum).toBe(5000);
      expect(result.reserveFundActual).toBe(2000);
      expect(result.balance).toBe(2000);
    });
  });

  describe('getBalanceHistory', () => {
    beforeEach(() => {
      jest.useFakeTimers({ now: new Date('2026-04-15T10:00:00Z') });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    function mockCurrentBalance(income: number, expenses: number): void {
      (mocks.prisma.client.transaction.aggregate as jest.Mock)
        .mockResolvedValueOnce({ _sum: { amount: income } })
        .mockResolvedValueOnce({ _sum: { amount: expenses } });
    }

    it('returns flat history when no transactions exist', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue(MOCK_BUILDING);
      mockCurrentBalance(10000, 0);
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getBalanceHistory(STUDIO_ID, { buildingId: BUILDING_ID, months: 3, years: 1 });

      expect(result.history).toHaveLength(3);
      expect(result.history[0]).toEqual({ year: 2026, month: 2, value: 10000 });
      expect(result.history[1]).toEqual({ year: 2026, month: 3, value: 10000 });
      expect(result.history[2]).toEqual({ year: 2026, month: 4, value: 10000 });
    });

    it('computes balance at end of each month working backwards from current balance', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue(MOCK_BUILDING);
      mockCurrentBalance(10000, 0);
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([
        { date: new Date('2026-04-05'), amount: 500, type: 'uscita' },
        { date: new Date('2026-03-10'), amount: 2000, type: 'entrata' },
        { date: new Date('2026-02-20'), amount: 1000, type: 'uscita' },
      ]);

      const result = await service.getBalanceHistory(STUDIO_ID, { buildingId: BUILDING_ID, months: 3, years: 1 });

      expect(result.history[2]).toEqual({ year: 2026, month: 4, value: 10000 });
      expect(result.history[1]).toEqual({ year: 2026, month: 3, value: 10500 });
      expect(result.history[0]).toEqual({ year: 2026, month: 2, value: 8500 });
    });

    it('anchors the history on the derived cash balance, ignoring the stale building.balance', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, balance: 99999 });
      mockCurrentBalance(2000, 500);
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getBalanceHistory(STUDIO_ID, { buildingId: BUILDING_ID, months: 2, years: 1 });

      expect(result.history.every((h) => h.value === 1500)).toBe(true);
    });

    it('aggregates yearly breakdown income and expenses', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, balance: 10000 });
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([
        { date: new Date('2026-03-10'), amount: 2000, type: 'entrata' },
        { date: new Date('2026-04-05'), amount: 500, type: 'uscita' },
        { date: new Date('2025-06-10'), amount: 3000, type: 'entrata' },
        { date: new Date('2025-07-15'), amount: 1500, type: 'uscita' },
      ]);

      const result = await service.getBalanceHistory(STUDIO_ID, { buildingId: BUILDING_ID, months: 12, years: 2 });

      expect(result.breakdown).toHaveLength(2);
      expect(result.breakdown[0]).toEqual({ year: 2025, income: 3000, expenses: 1500 });
      expect(result.breakdown[1]).toEqual({ year: 2026, income: 2000, expenses: 500 });
    });

    it('uses default months=12 and years=2 when not provided', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, balance: 10000 });
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getBalanceHistory(STUDIO_ID, { buildingId: BUILDING_ID });

      expect(result.history).toHaveLength(12);
      expect(result.breakdown).toHaveLength(2);
    });

    it('throws NotFoundException for building from another studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_BUILDING,
        studioId: 'other',
      });

      await expect(
        service.getBalanceHistory(STUDIO_ID, { buildingId: BUILDING_ID, months: 3, years: 1 }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('get', () => {
    it('returns transaction detail', async () => {
      const result = await service.get('t1', STUDIO_ID);
      expect(result).toHaveProperty('id', 't1');
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.transaction.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_TRANSACTION,
        building: { ...MOCK_TRANSACTION.building, studioId: 'other' },
      });
      await expect(service.get('t1', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for inactive transaction', async () => {
      (mocks.prisma.client.transaction.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_TRANSACTION,
        isActive: false,
      });
      await expect(service.get('t1', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('soft deletes transaction', async () => {
      await service.delete('t1', STUDIO_ID);
      expect(mocks.prisma.client.transaction.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 't1' }, data: { isActive: false } }),
      );
    });
  });

  describe('markPaid', () => {
    it('sets paidAt to now on the transaction', async () => {
      await service.markPaid('t1', STUDIO_ID);
      expect(mocks.prisma.client.transaction.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 't1' },
          data: expect.objectContaining({ paidAt: expect.any(Date) }),
        }),
      );
    });
  });

  describe('list', () => {
    it('returns paginated results', async () => {
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([MOCK_TRANSACTION]);
      (mocks.prisma.client.transaction.count as jest.Mock).mockResolvedValue(1);
      const result = await service.list(STUDIO_ID, {});
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
    });

    it('filters by type', async () => {
      await service.list(STUDIO_ID, { type: 'uscita' } as any);
      expect(mocks.prisma.client.transaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ type: 'uscita' }),
        }),
      );
    });

    it('filters by date range', async () => {
      await service.list(STUDIO_ID, { dateFrom: '2026-01-01', dateTo: '2026-12-31' } as any);
      expect(mocks.prisma.client.transaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            date: { gte: new Date('2026-01-01'), lte: new Date('2026-12-31') },
          }),
        }),
      );
    });

    it('filters by search on description', async () => {
      await service.list(STUDIO_ID, { search: 'Pulizia' } as any);
      expect(mocks.prisma.client.transaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            description: { contains: 'Pulizia', mode: 'insensitive' },
          }),
        }),
      );
    });
  });
});
