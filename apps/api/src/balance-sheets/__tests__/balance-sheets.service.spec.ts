import { NotFoundException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BalanceSheetsService } from '../balance-sheets.service';

const dec = (value: number): Prisma.Decimal => new Prisma.Decimal(value);

const MOCK_BUILDING = { id: 'b1', studioId: 'st1' };
const MOCK_LINES = [
  {
    id: 'l1',
    balanceSheetId: 'bs1',
    category: 'pulizie',
    amount: dec(3200),
    notes: null,
    supplierId: null,
    supplier: null,
  },
  {
    id: 'l2',
    balanceSheetId: 'bs1',
    category: 'utenze',
    amount: dec(4800),
    notes: null,
    supplierId: null,
    supplier: null,
  },
];
const MOCK_BS = {
  id: 'bs1',
  buildingId: 'b1',
  year: 2026,
  type: 'consuntivo',
  total: dec(8000),
  uploadedBy: 'u1',
  aiSummary: null,
  aiSummaryGeneratedAt: null,
  lockedAt: null,
  lockedById: null,
  lockedReason: null,
  lines: MOCK_LINES,
  createdAt: new Date('2026-01-01'),
  building: { studioId: 'st1' },
};

function createMocks() {
  return {
    prisma: {
      client: {
        balanceSheet: {
          findMany: jest.fn(() => Promise.resolve([MOCK_BS])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_BS)),
          count: jest.fn(() => Promise.resolve(1)),
          create: jest.fn(() => Promise.resolve(MOCK_BS)),
          update: jest.fn(() => Promise.resolve(MOCK_BS)),
          delete: jest.fn(() => Promise.resolve()),
        },
        balanceSheetLine: {
          deleteMany: jest.fn(() => Promise.resolve()),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        condomino: {
          findMany: jest.fn(() => Promise.resolve([{ id: 'c1', userId: 'u-cond', buildingId: 'b1' }])),
        },
        unit: {
          findMany: jest.fn(() =>
            Promise.resolve([
              {
                id: 'u1',
                millesimi: dec(400),
                unitCondomini: [
                  {
                    condominoId: 'c1',
                    titolo: 'proprietario',
                    condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
                  },
                ],
              },
              {
                id: 'u2',
                millesimi: dec(600),
                unitCondomini: [
                  {
                    condominoId: 'c2',
                    titolo: 'proprietario',
                    condomino: { user: { firstName: 'Anna', lastName: 'Verdi' } },
                  },
                ],
              },
            ]),
          ),
        },
        rate: {
          findMany: jest.fn(() =>
            Promise.resolve([
              {
                paidAmount: dec(1000),
                unit: { unitCondomini: [{ condominoId: 'c1' }] },
              },
              {
                paidAmount: dec(500),
                unit: { unitCondomini: [{ condominoId: 'c2' }] },
              },
            ]),
          ),
        },
      },
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('BalanceSheetsService', () => {
  let service: BalanceSheetsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new BalanceSheetsService(mocks.prisma as never, mocks.transactionalEmail as never);
  });

  describe('list', () => {
    it('returns paginated results', async () => {
      const result = await service.list('st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
    });
  });

  describe('create', () => {
    it('creates balance sheet with total calculated from lines', async () => {
      (mocks.prisma.client.balanceSheet.findUnique as jest.Mock).mockResolvedValueOnce(null);
      await service.create('st1', 'u1', {
        buildingId: 'b1',
        year: 2026,
        type: 'consuntivo' as never,
        lines: [
          { category: 'pulizie', amount: 3200 },
          { category: 'utenze', amount: 4800 },
        ],
      });
      expect(mocks.prisma.client.balanceSheet.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ total: 8000 }) }),
      );
    });

    it('throws ConflictException on duplicate year+type', async () => {
      await expect(
        service.create('st1', 'u1', {
          buildingId: 'b1',
          year: 2026,
          type: 'consuntivo' as never,
          lines: [{ category: 'test', amount: 100 }],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, studioId: 'other' });
      await expect(
        service.create('st1', 'u1', {
          buildingId: 'b1',
          year: 2026,
          type: 'consuntivo' as never,
          lines: [{ category: 'test', amount: 100 }],
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('deletes balance sheet', async () => {
      await service.delete('bs1', 'st1');
      expect(mocks.prisma.client.balanceSheet.delete).toHaveBeenCalledWith({ where: { id: 'bs1' } });
    });
  });

  describe('getDistribution', () => {
    it('distributes expenses by millesimi', async () => {
      const result = await service.getDistribution('b1', 'st1', 2026);
      expect(result).toHaveLength(2);

      const mario = result.find((d) => d.condominoName === 'Mario Rossi');
      expect(mario).toBeDefined();
      expect(mario?.millesimi).toBe(400);
      expect(mario?.totalDue).toBe(3200);
      expect(mario?.totalPaid).toBe(1000);
      expect(mario?.totalUnpaid).toBe(2200);

      const anna = result.find((d) => d.condominoName === 'Anna Verdi');
      expect(anna).toBeDefined();
      expect(anna?.millesimi).toBe(600);
      expect(anna?.totalDue).toBe(4800);
    });

    it('returns empty array when no consuntivo exists', async () => {
      (mocks.prisma.client.balanceSheet.findUnique as jest.Mock).mockResolvedValueOnce(null);
      const result = await service.getDistribution('b1', 'st1', 2026);
      expect(result).toEqual([]);
    });

    it('distributes category amounts proportionally', async () => {
      const result = await service.getDistribution('b1', 'st1', 2026);
      const mario = result.find((d) => d.condominoName === 'Mario Rossi');
      const pulizie = mario?.categories?.find((c) => c.category === 'pulizie');
      expect(pulizie?.amount).toBe(1280);
    });
  });

  const CONDOMINO_USER = { id: 'u-cond', role: 'condomino', studioId: null } as never;

  describe('listForCondomino', () => {
    it('returns balance sheets scoped to condomino building', async () => {
      const result = await service.listForCondomino(CONDOMINO_USER, {});
      expect(result.data).toHaveLength(1);
      expect(mocks.prisma.client.balanceSheet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ buildingId: 'b1' }),
        }),
      );
    });

    it('returns empty when condomino not found', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([]);
      const result = await service.listForCondomino(CONDOMINO_USER, {});
      expect(result.data).toEqual([]);
    });
  });

  describe('getForCondomino', () => {
    it('returns balance sheet for condomino', async () => {
      const result = await service.getForCondomino('bs1', CONDOMINO_USER);
      expect(result.id).toBe('bs1');
    });

    it('throws when condomino not found', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([]);
      await expect(service.getForCondomino('bs1', CONDOMINO_USER)).rejects.toThrow(NotFoundException);
    });

    it('throws when balance sheet belongs to another building', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([
        { id: 'c1', userId: 'u-cond', buildingId: 'other-building' },
      ]);
      await expect(service.getForCondomino('bs1', CONDOMINO_USER)).rejects.toThrow(NotFoundException);
    });
  });
});
