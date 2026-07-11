import { BadRequestException } from '@nestjs/common';
import { applyReconciliationAccounting, AppliedLineEffect, MovementForPosting } from '../reconciliation.posting';
import { PostEntryArgs } from '../../accounting/journal.service';

const ACCOUNTS = [
  { id: 'acc-banca', code: '1.02' },
  { id: 'acc-crediti', code: '1.10' },
  { id: 'acc-erario', code: '2.02' },
  { id: 'acc-mora', code: '4.03' },
  { id: 'acc-pulizie', code: '5.10' },
  { id: 'acc-spese-banca', code: '5.50' },
  { id: 'acc-altri', code: '5.90' },
];

const USCITA: MovementForPosting = {
  id: 'm1',
  buildingId: 'b1',
  sign: 'uscita',
  date: new Date('2026-06-25'),
  amount: 1000,
  description: 'Pagamento FT 42/2026',
};

function createMocks() {
  return {
    tx: {
      account: {
        count: jest.fn(() => Promise.resolve(ACCOUNTS.length)),
        findMany: jest.fn(() => Promise.resolve(ACCOUNTS)),
      },
      building: { findUnique: jest.fn(() => Promise.resolve({ fiscalYearStartMonth: 1 })) },
      withholdingDebt: { createMany: jest.fn(() => Promise.resolve({ count: 1 })) },
    },
    journal: { postEntry: jest.fn(() => Promise.resolve({})) },
  };
}

function postedArgs(mocks: ReturnType<typeof createMocks>): PostEntryArgs {
  return (mocks.journal.postEntry as jest.Mock).mock.calls[0][1] as PostEntryArgs;
}

function balance(args: PostEntryArgs): { debit: number; credit: number } {
  return args.lines.reduce(
    (totals, line) => ({ debit: totals.debit + (line.debit ?? 0), credit: totals.credit + (line.credit ?? 0) }),
    { debit: 0, credit: 0 },
  );
}

describe('applyReconciliationAccounting', () => {
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
  });

  it('posts a locked entry with withholding split on a settled invoice', async () => {
    const effects: AppliedLineEffect[] = [
      {
        line: { invoiceId: 'i1', amount: 1000 },
        expenseAccountCode: '5.10',
        withholding: { invoiceId: 'i1', supplierId: 's1', amount: 220, ritenutaType: 20 },
      },
    ];
    await applyReconciliationAccounting(mocks.tx as never, mocks.journal as never, USCITA, effects);
    const args = postedArgs(mocks);
    expect(args.sourceType).toBe('reconciliation');
    expect(args.sourceId).toBe('m1');
    expect(args.lockedAt).toBeInstanceOf(Date);
    expect(args.lines).toEqual([
      { accountId: 'acc-pulizie', debit: 1220 },
      { accountId: 'acc-erario', credit: 220 },
      { accountId: 'acc-banca', credit: 1000 },
    ]);
    expect(balance(args)).toEqual({ debit: 1220, credit: 1220 });
    expect(mocks.tx.withholdingDebt.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          buildingId: 'b1',
          invoiceId: 'i1',
          supplierId: 's1',
          amount: 220,
          ritenutaType: 20,
          paymentDate: USCITA.date,
          fiscalYear: 2026,
        }),
      ],
    });
  });

  it('falls back to altri costi when the supplier expense code is missing', async () => {
    const effects: AppliedLineEffect[] = [{ line: { invoiceId: 'i1', amount: 1000 }, expenseAccountCode: '9.99' }];
    await applyReconciliationAccounting(mocks.tx as never, mocks.journal as never, USCITA, effects);
    const args = postedArgs(mocks);
    expect(args.lines[0]).toEqual({ accountId: 'acc-altri', debit: 1000 });
    expect(mocks.tx.withholdingDebt.createMany).not.toHaveBeenCalled();
  });

  it('posts quick account lines against banca on uscita', async () => {
    const effects: AppliedLineEffect[] = [{ line: { accountCode: '5.50', amount: 5.5 } }];
    await applyReconciliationAccounting(mocks.tx as never, mocks.journal as never, { ...USCITA, amount: 5.5 }, effects);
    const args = postedArgs(mocks);
    expect(args.lines).toEqual([
      { accountId: 'acc-spese-banca', debit: 5.5 },
      { accountId: 'acc-banca', credit: 5.5 },
    ]);
  });

  it('posts banca in dare and crediti or quick income in avere on entrata', async () => {
    const entrata: MovementForPosting = { ...USCITA, sign: 'entrata', amount: 600 };
    const effects: AppliedLineEffect[] = [
      { line: { rateId: 'r1', amount: 525 } },
      { line: { accountCode: '4.03', amount: 75 } },
    ];
    await applyReconciliationAccounting(mocks.tx as never, mocks.journal as never, entrata, effects);
    const args = postedArgs(mocks);
    expect(args.lines).toEqual([
      { accountId: 'acc-banca', debit: 600 },
      { accountId: 'acc-crediti', credit: 525 },
      { accountId: 'acc-mora', credit: 75 },
    ]);
    expect(balance(args)).toEqual({ debit: 600, credit: 600 });
  });

  it('rejects quick account codes missing from the chart', async () => {
    const effects: AppliedLineEffect[] = [{ line: { accountCode: '7.77', amount: 10 } }];
    await expect(
      applyReconciliationAccounting(mocks.tx as never, mocks.journal as never, { ...USCITA, amount: 10 }, effects),
    ).rejects.toThrow(BadRequestException);
    expect(mocks.journal.postEntry).not.toHaveBeenCalled();
  });
});
