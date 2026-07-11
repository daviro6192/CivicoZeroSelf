import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { BudgetsService } from '../budgets.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', isActive: true };

const MOCK_BUDGET = {
  id: 'bud1',
  buildingId: 'b1',
  fiscalYear: 2027,
  notes: null,
  createdAt: new Date('2026-07-01T10:00:00Z'),
  updatedAt: new Date('2026-07-01T10:00:00Z'),
  building: { studioId: 'st1' },
  lines: [
    { id: 'l2', accountId: 'pulizie', amount: 1200, account: { code: '5.10', name: 'Pulizie' } },
    { id: 'l1', accountId: 'energia', amount: 800, account: { code: '5.01', name: 'Energia elettrica' } },
  ],
};

const MOCK_CONSUNTIVO = {
  buildingId: 'b1',
  fiscalYear: 2026,
  expenseGroups: [
    {
      code: '5',
      name: 'Costi',
      total: 2000,
      lines: [
        { accountId: 'energia', code: '5.01', name: 'Energia elettrica', amount: 800 },
        { accountId: 'pulizie', code: '5.10', name: 'Pulizie', amount: 1200 },
      ],
    },
  ],
};

function createMocks() {
  const txClient = {
    budgetLine: { deleteMany: jest.fn(() => Promise.resolve({ count: 2 })) },
    budget: { update: jest.fn(() => Promise.resolve(MOCK_BUDGET)) },
  };
  return {
    txClient,
    statements: { getConsuntivo: jest.fn(() => Promise.resolve(MOCK_CONSUNTIVO)) },
    prisma: {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        budget: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUDGET)),
          create: jest.fn(() => Promise.resolve(MOCK_BUDGET)),
          delete: jest.fn(() => Promise.resolve({})),
        },
        account: {
          findMany: jest.fn((args: { where: { id: { in: string[] } } }) =>
            Promise.resolve(
              args.where.id.in
                .filter((id) => ['energia', 'pulizie'].includes(id))
                .map((id) => ({ id, _count: { children: 0 } })),
            ),
          ),
        },
        $transaction: jest.fn((fn: (tx: typeof txClient) => Promise<unknown>) => fn(txClient)),
      },
    },
  };
}

describe('BudgetsService', () => {
  let service: BudgetsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new BudgetsService(mocks.prisma as never, mocks.statements as never);
  });

  describe('get', () => {
    it('returns the budget with lines sorted by code and total', async () => {
      const result = await service.get('st1', { buildingId: 'b1', fiscalYear: 2027 });
      expect(result.lines.map((line) => line.code)).toEqual(['5.01', '5.10']);
      expect(result.total).toBe(2000);
    });

    it('throws when the budget does not exist', async () => {
      (mocks.prisma.client.budget.findUnique as jest.Mock).mockResolvedValueOnce(null);
      await expect(service.get('st1', { buildingId: 'b1', fiscalYear: 2027 })).rejects.toThrow(NotFoundException);
    });

    it('rejects buildings of another studio', async () => {
      mocks.prisma.client.building.findUnique.mockResolvedValueOnce({ ...MOCK_BUILDING, studioId: 'x' } as never);
      await expect(service.get('st1', { buildingId: 'b1', fiscalYear: 2027 })).rejects.toThrow(NotFoundException);
    });
  });

  describe('createFromConsuntivo', () => {
    it('clones consuntivo expense lines applying the flat variation', async () => {
      (mocks.prisma.client.budget.findUnique as jest.Mock).mockResolvedValueOnce(null);
      await service.createFromConsuntivo('st1', {
        buildingId: 'b1',
        fiscalYear: 2027,
        sourceFiscalYear: 2026,
        variationPct: 10,
      });
      expect(mocks.statements.getConsuntivo).toHaveBeenCalledWith('st1', { buildingId: 'b1', fiscalYear: 2026 });
      const created = (mocks.prisma.client.budget.create as jest.Mock).mock.calls[0][0] as {
        data: { fiscalYear: number; lines: { create: { accountId: string; amount: number }[] } };
      };
      expect(created.data.fiscalYear).toBe(2027);
      expect(created.data.lines.create).toEqual([
        { accountId: 'energia', amount: 880 },
        { accountId: 'pulizie', amount: 1320 },
      ]);
    });

    it('rejects when a budget already exists for the fiscal year', async () => {
      await expect(
        service.createFromConsuntivo('st1', { buildingId: 'b1', fiscalYear: 2027, sourceFiscalYear: 2026 }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('update', () => {
    it('replaces the lines transactionally', async () => {
      await service.update('bud1', 'st1', {
        notes: 'preventivo 2027',
        lines: [{ accountId: 'energia', amount: 900 }],
      });
      expect(mocks.txClient.budgetLine.deleteMany).toHaveBeenCalledWith({ where: { budgetId: 'bud1' } });
      const updated = (mocks.txClient.budget.update as jest.Mock).mock.calls[0][0] as {
        data: { notes: string | null; lines: { create: { accountId: string; amount: number }[] } };
      };
      expect(updated.data.notes).toBe('preventivo 2027');
      expect(updated.data.lines.create).toEqual([{ accountId: 'energia', amount: 900 }]);
    });

    it('rejects duplicated accounts in the lines', async () => {
      await expect(
        service.update('bud1', 'st1', {
          lines: [
            { accountId: 'energia', amount: 900 },
            { accountId: 'energia', amount: 100 },
          ],
        }),
      ).rejects.toThrow('DUPLICATE_BUDGET_LINE');
    });

    it('rejects accounts that are not expense leaves of the building', async () => {
      (mocks.prisma.client.account.findMany as jest.Mock).mockResolvedValueOnce([]);
      await expect(service.update('bud1', 'st1', { lines: [{ accountId: 'banca', amount: 900 }] })).rejects.toThrow(
        'INVALID_BUDGET_ACCOUNT',
      );
    });

    it('rejects group accounts', async () => {
      (mocks.prisma.client.account.findMany as jest.Mock).mockResolvedValueOnce([
        { id: 'g5', _count: { children: 3 } },
      ]);
      await expect(service.update('bud1', 'st1', { lines: [{ accountId: 'g5', amount: 900 }] })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects budgets of another studio', async () => {
      (mocks.prisma.client.budget.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_BUDGET,
        building: { studioId: 'x' },
      });
      await expect(service.update('bud1', 'st1', { lines: [] })).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('deletes the budget', async () => {
      await service.delete('bud1', 'st1');
      expect(mocks.prisma.client.budget.delete).toHaveBeenCalledWith({ where: { id: 'bud1' } });
    });
  });
});
