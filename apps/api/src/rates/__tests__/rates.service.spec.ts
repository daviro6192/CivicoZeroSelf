import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { RatesService } from '../rates.service';

const MOCK_BUILDING = {
  id: 'b1',
  name: 'Aurora',
  studioId: 'st1',
  fiscalYearStartMonth: 1,
  lateInterestRate: 3,
};

function makeUnitCondomino(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'uc1',
    unitId: 'unit1',
    condominoId: 'c1',
    titolo: 'proprietario',
    condomino: {
      id: 'c1',
      user: { id: 'u1', firstName: 'Mario', lastName: 'Rossi', email: 'mario@test.it' },
    },
    ...overrides,
  };
}

const MOCK_UNIT = {
  id: 'unit1',
  number: 'A1',
  millesimi: 500,
  buildingId: 'b1',
  unitCondomini: [makeUnitCondomino()],
};

const MOCK_RATE = {
  id: 'r1',
  unitId: 'unit1',
  buildingId: 'b1',
  year: 2026,
  quarter: 'Q1',
  amount: 2500,
  paidAmount: 0,
  lateInterestAmount: 0,
  dueDate: new Date('2026-03-31'),
  status: 'unpaid',
  paidDate: null,
  unit: MOCK_UNIT,
  building: { studioId: 'st1' },
  createdAt: new Date('2026-01-01'),
};

function createMocks() {
  return {
    prisma: {
      client: {
        rate: {
          findMany: jest.fn(() => Promise.resolve([MOCK_RATE])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_RATE)),
          count: jest.fn(() => Promise.resolve(1)),
          create: jest.fn(() => Promise.resolve(MOCK_RATE)),
          update: jest.fn(() => Promise.resolve(MOCK_RATE)),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        balanceSheet: {
          findUnique: jest.fn(({ where }: { where: { buildingId_year_type: { type: string } } }) =>
            Promise.resolve(where.buildingId_year_type.type === 'preventivo' ? { total: 10000 } : null),
          ),
        },
        unit: {
          findMany: jest.fn(() =>
            Promise.resolve([
              { id: 'unit1', millesimi: 500 },
              { id: 'unit2', millesimi: 500 },
            ]),
          ),
        },
        unitCondomino: {
          findMany: jest.fn(() => Promise.resolve([makeUnitCondomino()])),
        },
        transaction: {
          create: jest.fn(() => Promise.resolve({ id: 't1' })),
        },
        account: {
          count: jest.fn(() => Promise.resolve(30)),
          findMany: jest.fn(() =>
            Promise.resolve([
              { id: 'a-banca', code: '1.02' },
              { id: 'a-crediti', code: '1.10' },
              { id: 'a-quote', code: '4.01' },
              { id: 'a-mora', code: '4.03' },
            ]),
          ),
        },
      },
    },
    delinquenciesService: {
      recomputeForCondomino: jest.fn(() => Promise.resolve()),
      recomputeForBuilding: jest.fn(() => Promise.resolve()),
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
    journal: {
      postEntry: jest.fn(() => Promise.resolve({})),
    },
  };
}

describe('RatesService', () => {
  let service: RatesService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new RatesService(
      mocks.prisma as never,
      mocks.delinquenciesService as never,
      mocks.transactionalEmail as never,
      mocks.journal as never,
    );
  });

  describe('list', () => {
    it('returns paginated results', async () => {
      const result = await service.list('st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
    });
  });

  describe('generate', () => {
    it('creates rates for each unit proportional to millesimi', async () => {
      (mocks.prisma.client.rate.findUnique as jest.Mock).mockResolvedValue(null);
      const result = await service.generate('st1', 'b1', { year: 2026, quarter: 'Q1' as never });
      expect(result).toHaveLength(2);
      expect(mocks.prisma.client.rate.create).toHaveBeenCalledTimes(2);
      const createCall = (mocks.prisma.client.rate.create as jest.Mock).mock.calls[0][0];
      expect(createCall.data.amount).toBe(1250);
    });

    it('triggers delinquencies recompute for the building after generation', async () => {
      (mocks.prisma.client.rate.findUnique as jest.Mock).mockResolvedValue(null);
      await service.generate('st1', 'b1', { year: 2026, quarter: 'Q1' as never });
      expect(mocks.delinquenciesService.recomputeForBuilding).toHaveBeenCalledWith('b1');
    });

    it('posts an emission journal entry for the generated total', async () => {
      (mocks.prisma.client.rate.findUnique as jest.Mock).mockResolvedValue(null);
      await service.generate('st1', 'b1', { year: 2026, quarter: 'Q1' as never });
      const args = (mocks.journal.postEntry as jest.Mock).mock.calls[0]?.[1] as Record<string, unknown>;
      expect(args.sourceType).toBe('rate');
      expect(args.lines).toEqual([
        { accountId: 'a-crediti', debit: 5000 },
        { accountId: 'a-quote', credit: 5000 },
      ]);
    });

    it('throws BadRequestException when no balance sheet exists', async () => {
      (mocks.prisma.client.balanceSheet.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.generate('st1', 'b1', { year: 2026, quarter: 'Q1' as never })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws ConflictException when all rates already exist', async () => {
      await expect(service.generate('st1', 'b1', { year: 2026, quarter: 'Q1' as never })).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, studioId: 'other' });
      await expect(service.generate('st1', 'b1', { year: 2026, quarter: 'Q1' as never })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('pay', () => {
    it('registers partial payment and updates status', async () => {
      (mocks.prisma.client.rate.update as jest.Mock).mockResolvedValue({
        ...MOCK_RATE,
        paidAmount: 1000,
        status: 'partially_paid',
      });
      const result = await service.pay('r1', 'st1', { amount: 1000 });
      expect(mocks.prisma.client.rate.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ paidAmount: 1000, status: 'partially_paid' }),
        }),
      );
      expect(result.paidAmount).toBe(1000);
    });

    it('marks as paid when full amount is reached', async () => {
      (mocks.prisma.client.rate.update as jest.Mock).mockResolvedValue({
        ...MOCK_RATE,
        paidAmount: 2500,
        status: 'paid',
      });
      await service.pay('r1', 'st1', { amount: 2500 });
      expect(mocks.prisma.client.rate.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'paid' }),
        }),
      );
    });

    it('marks as paid when the principal quota is covered despite accrued late interest', async () => {
      (mocks.prisma.client.rate.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_RATE, lateInterestAmount: 300 });
      (mocks.prisma.client.rate.update as jest.Mock).mockResolvedValue({
        ...MOCK_RATE,
        paidAmount: 2500,
        status: 'paid',
      });
      await service.pay('r1', 'st1', { amount: 2500 });
      expect(mocks.prisma.client.rate.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ paidAmount: 2500, status: 'paid' }),
        }),
      );
    });

    it('throws BadRequestException on overpayment', async () => {
      await expect(service.pay('r1', 'st1', { amount: 5000 })).rejects.toThrow(BadRequestException);
    });

    it('still allows collecting accrued late interest on top of the principal', async () => {
      (mocks.prisma.client.rate.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_RATE, lateInterestAmount: 300 });
      await expect(service.pay('r1', 'st1', { amount: 2800 })).resolves.toBeDefined();
      await expect(service.pay('r1', 'st1', { amount: 2801 })).rejects.toThrow(BadRequestException);
    });

    it('triggers delinquencies recompute for the condomino after payment', async () => {
      await service.pay('r1', 'st1', { amount: 1000 });
      expect(mocks.delinquenciesService.recomputeForCondomino).toHaveBeenCalledWith('c1', 'b1');
    });

    it('posts a settlement journal entry linked to the rate', async () => {
      await service.pay('r1', 'st1', { amount: 1000 });
      const args = (mocks.journal.postEntry as jest.Mock).mock.calls[0]?.[1] as Record<string, unknown>;
      expect(args.sourceType).toBe('rate');
      expect(args.sourceId).toBe('r1');
      expect(args.lines).toEqual([
        { accountId: 'a-banca', debit: 1000 },
        { accountId: 'a-crediti', credit: 1000 },
      ]);
    });
  });

  describe('calculateLateInterest', () => {
    it('updates late interest for overdue rates and posts the accrual entry', async () => {
      const pastDue = new Date();
      pastDue.setDate(pastDue.getDate() - 30);
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([
        { id: 'r1', amount: 2500, paidAmount: 0, lateInterestAmount: 0, dueDate: pastDue },
      ]);
      const updated = await service.calculateLateInterest('b1', 'st1');
      expect(updated).toBe(1);
      expect(mocks.prisma.client.rate.update).toHaveBeenCalled();
      const args = (mocks.journal.postEntry as jest.Mock).mock.calls[0]?.[1] as Record<string, unknown>;
      expect(args.description).toBe('Interessi di mora maturati');
    });

    it('skips the accrual entry when nothing accrued', async () => {
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([]);
      await service.calculateLateInterest('b1', 'st1');
      expect(mocks.journal.postEntry).not.toHaveBeenCalled();
    });
  });
});
