import { NotFoundException } from '@nestjs/common';
import { StatementsService } from '../statements.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', fiscalYearStartMonth: 1 };

// Two-level chart: groups (parents) plus leaf accounts of every type.
const MOCK_ACCOUNTS = [
  { id: 'g1', code: '1', name: 'Attività', type: 'asset', parentId: null, notaIntegrativa: null },
  { id: 'banca', code: '1.02', name: 'Banca c/c', type: 'asset', parentId: 'g1', notaIntegrativa: null },
  {
    id: 'crediti',
    code: '1.10',
    name: 'Crediti v/condomini',
    type: 'asset',
    parentId: 'g1',
    notaIntegrativa: { text: 'crediti Q1' },
  },
  { id: 'g2', code: '2', name: 'Passività', type: 'liability', parentId: null, notaIntegrativa: null },
  {
    id: 'fornitori',
    code: '2.01',
    name: 'Debiti v/fornitori',
    type: 'liability',
    parentId: 'g2',
    notaIntegrativa: null,
  },
  { id: 'g3', code: '3', name: 'Patrimonio netto', type: 'equity', parentId: null, notaIntegrativa: null },
  { id: 'avanzo', code: '3.01', name: 'Avanzo esercizi', type: 'equity', parentId: 'g3', notaIntegrativa: null },
  { id: 'g4', code: '4', name: 'Ricavi', type: 'income', parentId: null, notaIntegrativa: null },
  { id: 'quote', code: '4.01', name: 'Quote ordinarie', type: 'income', parentId: 'g4', notaIntegrativa: null },
  { id: 'g5', code: '5', name: 'Costi', type: 'expense', parentId: null, notaIntegrativa: null },
  { id: 'pulizie', code: '5.10', name: 'Pulizie', type: 'expense', parentId: 'g5', notaIntegrativa: null },
];

// Ledger: quote emesse 1000 (crediti/quote), incasso 600 (banca/crediti), fattura pulizie 400 pagata banca.
const CUMULATIVE_SUMS = [
  { accountId: 'banca', _sum: { debit: 600, credit: 400 } },
  { accountId: 'crediti', _sum: { debit: 1000, credit: 600 } },
  { accountId: 'quote', _sum: { debit: 0, credit: 1000 } },
  { accountId: 'pulizie', _sum: { debit: 400, credit: 0 } },
];

function createMocks() {
  return {
    prisma: {
      client: {
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        account: {
          findMany: jest.fn(() => Promise.resolve(MOCK_ACCOUNTS)),
        },
        journalLine: {
          groupBy: jest.fn(() => Promise.resolve(CUMULATIVE_SUMS)),
        },
        withholdingDebt: {
          aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: 220 } })),
        },
      },
    },
  };
}

describe('StatementsService', () => {
  let service: StatementsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new StatementsService(mocks.prisma as never);
  });

  it('throws for buildings of another studio', async () => {
    await expect(service.getStatement('other', { buildingId: 'b1', fiscalYear: 2026 })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('builds a balanced stato patrimoniale from the ledger', async () => {
    const result = await service.getStatement('st1', { buildingId: 'b1', fiscalYear: 2026 });
    const sp = result.statoPatrimoniale;
    // banca 600-400=200, crediti 1000-600=400
    expect(sp.assets.total).toBe(600);
    expect(sp.liabilities.total).toBe(0);
    expect(sp.equity.total).toBe(0);
    // ricavi 1000 - costi 400
    expect(sp.cumulativeResult).toBe(600);
    expect(sp.balanced).toBe(true);
  });

  it('excludes group accounts from statement lines', async () => {
    const result = await service.getStatement('st1', { buildingId: 'b1', fiscalYear: 2026 });
    const codes = result.statoPatrimoniale.assets.lines.map((line) => line.code);
    expect(codes).toEqual(['1.02', '1.10']);
  });

  it('builds the conto economico with the fiscal year result', async () => {
    const result = await service.getStatement('st1', { buildingId: 'b1', fiscalYear: 2026 });
    const ce = result.contoEconomico;
    expect(ce.income.total).toBe(1000);
    expect(ce.expenses.total).toBe(400);
    expect(ce.result).toBe(600);
  });

  it('includes nota integrativa text on statement lines', async () => {
    const result = await service.getStatement('st1', { buildingId: 'b1', fiscalYear: 2026 });
    const crediti = result.statoPatrimoniale.assets.lines.find((line) => line.code === '1.10');
    expect(crediti?.notaIntegrativa).toBe('crediti Q1');
  });

  it('queries cumulative sums up to period end and period sums within the fiscal year', async () => {
    await service.getStatement('st1', { buildingId: 'b1', fiscalYear: 2026 });
    const calls = (mocks.prisma.client.journalLine.groupBy as jest.Mock).mock.calls as {
      0: { where: { journalEntry: { date: { gte?: Date; lt: Date } } } };
    }[];
    expect(calls).toHaveLength(2);
    const cumulative = calls[0]?.[0].where.journalEntry.date;
    const period = calls[1]?.[0].where.journalEntry.date;
    expect(cumulative?.gte).toBeUndefined();
    expect(cumulative?.lt).toEqual(new Date(Date.UTC(2027, 0, 1)));
    expect(period?.gte).toEqual(new Date(Date.UTC(2026, 0, 1)));
    expect(period?.lt).toEqual(new Date(Date.UTC(2027, 0, 1)));
  });

  it('uses the fiscal year start month of the building', async () => {
    mocks.prisma.client.building.findUnique.mockResolvedValueOnce({
      ...MOCK_BUILDING,
      fiscalYearStartMonth: 7,
    } as never);
    const result = await service.getStatement('st1', { buildingId: 'b1', fiscalYear: 2026 });
    expect(result.periodStart).toBe('2026-07-01');
    expect(result.periodEnd).toBe('2027-07-01');
  });

  describe('getConsuntivo', () => {
    it('groups non-zero leaves under their mastro with totals and result', async () => {
      const result = await service.getConsuntivo('st1', { buildingId: 'b1', fiscalYear: 2026 });
      expect(result.incomeGroups).toEqual([
        {
          code: '4',
          name: 'Ricavi',
          total: 1000,
          lines: [{ accountId: 'quote', code: '4.01', name: 'Quote ordinarie', amount: 1000 }],
        },
      ]);
      expect(result.expenseGroups).toEqual([
        {
          code: '5',
          name: 'Costi',
          total: 400,
          lines: [{ accountId: 'pulizie', code: '5.10', name: 'Pulizie', amount: 400 }],
        },
      ]);
      expect(result.totalIncome).toBe(1000);
      expect(result.totalExpenses).toBe(400);
      expect(result.result).toBe(600);
    });

    it('reports the withholding accrued in the fiscal year', async () => {
      const result = await service.getConsuntivo('st1', { buildingId: 'b1', fiscalYear: 2026 });
      expect(result.totalWithholding).toBe(220);
      expect(mocks.prisma.client.withholdingDebt.aggregate).toHaveBeenCalledWith({
        _sum: { amount: true },
        where: { buildingId: 'b1', fiscalYear: 2026 },
      });
    });

    it('throws for buildings of another studio', async () => {
      await expect(service.getConsuntivo('other', { buildingId: 'b1', fiscalYear: 2026 })).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
