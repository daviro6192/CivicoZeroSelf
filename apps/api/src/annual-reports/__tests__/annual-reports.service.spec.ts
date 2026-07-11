import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { AnnualReportsService } from '../annual-reports.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1' };

const MOCK_REPORT = {
  id: 'ar1',
  buildingId: 'b1',
  year: 2025,
  status: 'draft',
  totalIncome: 10000,
  totalExpenses: 8000,
  balance: 2000,
  explanatoryNotes: null,
  aiSummary: null,
  assemblyId: null,
  expenseCategories: [
    { id: 'c1', annualReportId: 'ar1', category: 'pulizie', amount: 3000 },
    { id: 'c2', annualReportId: 'ar1', category: 'energia', amount: 5000 },
  ],
  building: { studioId: 'st1' },
  createdAt: new Date('2025-12-31'),
};

function createMocks() {
  return {
    prisma: {
      client: {
        annualReport: {
          findMany: jest.fn(() => Promise.resolve([MOCK_REPORT])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_REPORT)),
          count: jest.fn(() => Promise.resolve(1)),
          create: jest.fn((args: { data: { expenseCategories?: { create: unknown[] } } }) =>
            Promise.resolve({
              ...MOCK_REPORT,
              expenseCategories: (args.data.expenseCategories?.create ?? []) as never,
            }),
          ),
          update: jest.fn(() => Promise.resolve(MOCK_REPORT)),
          delete: jest.fn(() => Promise.resolve(MOCK_REPORT)),
        },
        annualReportExpenseCategory: {
          deleteMany: jest.fn(() => Promise.resolve({ count: 2 })),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        transaction: {
          findMany: jest.fn(() =>
            Promise.resolve([
              { type: 'entrata', amount: 5000, category: 'rate' },
              { type: 'entrata', amount: 5000, category: 'rate' },
              { type: 'uscita', amount: 3000, category: 'pulizie' },
              { type: 'uscita', amount: 5000, category: 'energia' },
            ]),
          ),
        },
        balanceSheet: {
          findUnique: jest.fn(() =>
            Promise.resolve({
              total: 9000,
              lines: [
                { category: 'pulizie', amount: 3500 },
                { category: 'energia', amount: 5500 },
              ],
            }),
          ),
        },
        assembly: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'a1', buildingId: 'b1' })),
          update: jest.fn(() => Promise.resolve({ id: 'a1' })),
        },
        condomino: {
          findMany: jest.fn(() =>
            Promise.resolve([
              { id: 'c1', user: { id: 'u1', email: 'mario@test.it', firstName: 'Mario', lastName: 'Rossi' } },
            ]),
          ),
        },
        unit: {
          findMany: jest.fn(() =>
            Promise.resolve([
              {
                id: 'unit1',
                millesimi: 600,
                unitCondomini: [
                  {
                    condominoId: 'c1',
                    titolo: 'proprietario',
                    condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
                  },
                ],
              },
              {
                id: 'unit2',
                millesimi: 400,
                unitCondomini: [
                  {
                    condominoId: 'c2',
                    titolo: 'proprietario',
                    condomino: { user: { firstName: 'Luigi', lastName: 'Verdi' } },
                  },
                ],
              },
            ]),
          ),
        },
        rate: {
          findMany: jest.fn(() =>
            Promise.resolve([
              { id: 'r1', paidAmount: 1500, unit: { unitCondomini: [{ condominoId: 'c1' }] } },
              { id: 'r2', paidAmount: 800, unit: { unitCondomini: [{ condominoId: 'c2' }] } },
            ]),
          ),
        },
        $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
      },
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('AnnualReportsService', () => {
  let service: AnnualReportsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new AnnualReportsService(mocks.prisma as never, mocks.transactionalEmail as never);
  });

  describe('list', () => {
    it('returns paginated reports scoped to studio', async () => {
      const result = await service.list('st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
      expect(mocks.prisma.client.annualReport.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ building: { studioId: 'st1' } }) }),
      );
    });
  });

  describe('get', () => {
    it('includes budget comparison from preventivo balance sheet', async () => {
      const result = await service.get('ar1', 'st1');
      expect(result.budgetComparison).toBeDefined();
      expect(result.budgetComparison?.totalBudgeted).toBe(9000);
      expect(result.budgetComparison?.lines).toHaveLength(2);
    });

    it('returns no budget comparison when preventivo missing', async () => {
      (mocks.prisma.client.balanceSheet.findUnique as jest.Mock).mockResolvedValue(null);
      const result = await service.get('ar1', 'st1');
      expect(result.budgetComparison).toBeUndefined();
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.annualReport.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_REPORT,
        building: { studioId: 'other' },
      });
      await expect(service.get('ar1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('generate', () => {
    beforeEach(() => {
      (mocks.prisma.client.annualReport.findUnique as jest.Mock).mockResolvedValue(null);
    });

    it('aggregates transactions by type and category', async () => {
      await service.generate('st1', { buildingId: 'b1', year: 2025 });
      const createCall = (mocks.prisma.client.annualReport.create as jest.Mock).mock.calls[0][0];
      expect(createCall.data.totalIncome).toBe(10000);
      expect(createCall.data.totalExpenses).toBe(8000);
      expect(createCall.data.balance).toBe(2000);
      expect(createCall.data.expenseCategories.create).toHaveLength(2);
    });

    it('throws ConflictException when report already exists', async () => {
      (mocks.prisma.client.annualReport.findUnique as jest.Mock).mockResolvedValue(MOCK_REPORT);
      await expect(service.generate('st1', { buildingId: 'b1', year: 2025 })).rejects.toThrow(ConflictException);
    });

    it('throws BadRequestException when no transactions found', async () => {
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([]);
      await expect(service.generate('st1', { buildingId: 'b1', year: 2025 })).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException for wrong studio building', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, studioId: 'other' });
      await expect(service.generate('st1', { buildingId: 'b1', year: 2025 })).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates explanatory notes on draft', async () => {
      await service.update('ar1', 'st1', { explanatoryNotes: 'updated' });
      expect(mocks.prisma.client.annualReport.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ explanatoryNotes: 'updated' }) }),
      );
    });

    it('replaces expense categories and recomputes totals', async () => {
      await service.update('ar1', 'st1', {
        expenseCategories: [
          { category: 'pulizie', amount: 1000 },
          { category: 'energia', amount: 2000 },
        ],
      });
      expect(mocks.prisma.client.annualReportExpenseCategory.deleteMany).toHaveBeenCalled();
      const updateCall = (mocks.prisma.client.annualReport.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data.totalExpenses).toBe(3000);
      expect(updateCall.data.balance).toBe(7000);
    });

    it('throws ConflictException when not draft', async () => {
      (mocks.prisma.client.annualReport.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_REPORT,
        status: 'approved',
      });
      await expect(service.update('ar1', 'st1', { explanatoryNotes: 'x' })).rejects.toThrow(ConflictException);
    });
  });

  describe('approve', () => {
    it('marks report as approved and links assembly', async () => {
      (mocks.prisma.client.annualReport.update as jest.Mock).mockResolvedValue({
        ...MOCK_REPORT,
        status: 'approved',
        assemblyId: 'a1',
      });
      await service.approve('ar1', 'st1', { assemblyId: 'a1' });
      expect(mocks.prisma.client.annualReport.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'approved', assemblyId: 'a1' }) }),
      );
      expect(mocks.prisma.client.assembly.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { annualReportId: 'ar1' } }),
      );
    });

    it('throws ConflictException when not draft', async () => {
      (mocks.prisma.client.annualReport.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_REPORT,
        status: 'approved',
      });
      await expect(service.approve('ar1', 'st1', { assemblyId: 'a1' })).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException when assembly does not match building', async () => {
      (mocks.prisma.client.assembly.findUnique as jest.Mock).mockResolvedValue({ id: 'a1', buildingId: 'other' });
      await expect(service.approve('ar1', 'st1', { assemblyId: 'a1' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('removes a draft report', async () => {
      await service.delete('ar1', 'st1');
      expect(mocks.prisma.client.annualReport.delete).toHaveBeenCalledWith({ where: { id: 'ar1' } });
    });

    it('throws ConflictException when approved', async () => {
      (mocks.prisma.client.annualReport.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_REPORT,
        status: 'approved',
      });
      await expect(service.delete('ar1', 'st1')).rejects.toThrow(ConflictException);
    });
  });

  describe('getDistribution', () => {
    it('distributes total expenses by millesimi share', async () => {
      const result = await service.getDistribution('ar1', 'st1');
      expect(result).toHaveLength(2);
      const mario = result.find((r) => r.condominoId === 'c1');
      const luigi = result.find((r) => r.condominoId === 'c2');
      expect(mario?.totalDue).toBeCloseTo(4800, 1);
      expect(luigi?.totalDue).toBeCloseTo(3200, 1);
      expect(mario?.totalPaid).toBe(1500);
    });

    it('distributes each category proportionally', async () => {
      const result = await service.getDistribution('ar1', 'st1');
      const mario = result.find((r) => r.condominoId === 'c1');
      const pulizie = mario?.categories?.find((c) => c.category === 'pulizie');
      expect(pulizie?.amount).toBeCloseTo(1800, 1);
    });

    it('returns empty when no millesimi', async () => {
      (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValue([]);
      const result = await service.getDistribution('ar1', 'st1');
      expect(result).toEqual([]);
    });

    it('returns empty when total expenses is zero', async () => {
      (mocks.prisma.client.annualReport.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_REPORT,
        totalExpenses: 0,
      });
      const result = await service.getDistribution('ar1', 'st1');
      expect(result).toEqual([]);
    });
  });
});
