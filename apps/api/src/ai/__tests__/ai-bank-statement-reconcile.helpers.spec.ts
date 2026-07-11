import {
  reconcileItems,
  type ReconcileDeps,
  type ReconcileRate,
  type ReconcileTransaction,
  type ReconcileSupplier,
} from '../ai-bank-statement-reconcile.helpers';
import type { BankStatementItem } from '../ai-bank-statement.helpers';

function makeItem(overrides: Partial<BankStatementItem> = {}): BankStatementItem {
  return {
    date: '2026-03-15',
    description: 'movimento',
    amount: 100,
    type: 'entrata',
    category: 'Generica',
    confidenceParse: 0.9,
    confidenceCategory: 0.9,
    ...overrides,
  };
}

function makeDeps(overrides: Partial<ReconcileDeps> = {}): ReconcileDeps {
  return { openRates: [], recentTransactions: [], suppliers: [], ...overrides };
}

describe('reconcileItems', () => {
  it('returns null reconciliation when no candidates match', () => {
    const out = reconcileItems([makeItem()], makeDeps());
    expect(out[0]?.reconciliation).toBeNull();
  });

  it('detects duplicate against recent transaction within 2 days and exact amount', () => {
    const tx: ReconcileTransaction = { id: 'tx1', date: new Date('2026-03-14'), amount: 100 };
    const out = reconcileItems([makeItem({ amount: 100 })], makeDeps({ recentTransactions: [tx] }));
    expect(out[0]?.reconciliation?.type).toBe('transaction');
    expect(out[0]?.reconciliation?.confidence).toBe(0.98);
    expect(out[0]?.reconciliation?.targetId).toBe('tx1');
  });

  it('does not flag duplicate when transaction is more than 2 days away', () => {
    const tx: ReconcileTransaction = { id: 'tx1', date: new Date('2026-03-10'), amount: 100 };
    const out = reconcileItems([makeItem({ amount: 100 })], makeDeps({ recentTransactions: [tx] }));
    expect(out[0]?.reconciliation).toBeNull();
  });

  it('matches open rate exactly for entrata', () => {
    const rate: ReconcileRate = {
      id: 'rate1',
      amount: 850,
      paidAmount: 0,
      condominoLabel: 'Rossi Mario',
      quarterLabel: 'Q1 2026',
    };
    const out = reconcileItems([makeItem({ amount: 850 })], makeDeps({ openRates: [rate] }));
    expect(out[0]?.reconciliation?.type).toBe('rate');
    expect(out[0]?.reconciliation?.confidence).toBe(0.95);
    expect(out[0]?.reconciliation?.reason).toContain('Q1 2026');
  });

  it('matches partial rate (within 1% tolerance) with lower confidence', () => {
    const rate: ReconcileRate = {
      id: 'rate1',
      amount: 1000,
      paidAmount: 0,
      condominoLabel: 'Bianchi Anna',
      quarterLabel: 'Q2 2026',
    };
    const out = reconcileItems([makeItem({ amount: 995 })], makeDeps({ openRates: [rate] }));
    expect(out[0]?.reconciliation?.type).toBe('rate');
    expect(out[0]?.reconciliation?.confidence).toBe(0.85);
    expect(out[0]?.reconciliation?.reason).toContain('Possibile');
  });

  it('skips fully paid rates', () => {
    const rate: ReconcileRate = {
      id: 'rate1',
      amount: 100,
      paidAmount: 100,
      condominoLabel: 'X',
      quarterLabel: 'Q1',
    };
    const out = reconcileItems([makeItem({ amount: 100 })], makeDeps({ openRates: [rate] }));
    expect(out[0]?.reconciliation).toBeNull();
  });

  it('does not try rate match for uscita items', () => {
    const rate: ReconcileRate = {
      id: 'rate1',
      amount: 100,
      paidAmount: 0,
      condominoLabel: 'X',
      quarterLabel: 'Q1',
    };
    const out = reconcileItems([makeItem({ amount: -100, type: 'uscita' })], makeDeps({ openRates: [rate] }));
    expect(out[0]?.reconciliation).toBeNull();
  });

  it('matches supplier name as substring of description for uscita', () => {
    const supplier: ReconcileSupplier = { id: 'sup1', company: 'Pulizie Bianchi', category: 'Pulizie' };
    const out = reconcileItems(
      [
        makeItem({
          amount: -480,
          type: 'uscita',
          description: 'Pagamento fattura pulizie bianchi marzo',
          category: 'Pulizie',
        }),
      ],
      makeDeps({ suppliers: [supplier] }),
    );
    expect(out[0]?.reconciliation?.type).toBe('supplier');
    expect(out[0]?.reconciliation?.confidence).toBe(0.9);
    expect(out[0]?.reconciliation?.reason).toContain('coerente');
  });

  it('lowers supplier confidence when category mismatch', () => {
    const supplier: ReconcileSupplier = { id: 'sup1', company: 'Acme', category: 'Pulizie' };
    const out = reconcileItems(
      [
        makeItem({
          amount: -100,
          type: 'uscita',
          description: 'pagamento ad ACME srl',
          category: 'Manutenzione',
        }),
      ],
      makeDeps({ suppliers: [supplier] }),
    );
    expect(out[0]?.reconciliation?.confidence).toBe(0.7);
  });

  it('does not match supplier with too short company name', () => {
    const supplier: ReconcileSupplier = { id: 'sup1', company: 'AB', category: 'Pulizie' };
    const out = reconcileItems(
      [makeItem({ amount: -100, type: 'uscita', description: 'pagamento ab xyz', category: 'Pulizie' })],
      makeDeps({ suppliers: [supplier] }),
    );
    expect(out[0]?.reconciliation).toBeNull();
  });

  it('prioritizes duplicate transaction over rate match', () => {
    const tx: ReconcileTransaction = { id: 'tx1', date: new Date('2026-03-15'), amount: 850 };
    const rate: ReconcileRate = {
      id: 'rate1',
      amount: 850,
      paidAmount: 0,
      condominoLabel: 'X',
      quarterLabel: 'Q1',
    };
    const out = reconcileItems([makeItem({ amount: 850 })], makeDeps({ recentTransactions: [tx], openRates: [rate] }));
    expect(out[0]?.reconciliation?.type).toBe('transaction');
  });
});
