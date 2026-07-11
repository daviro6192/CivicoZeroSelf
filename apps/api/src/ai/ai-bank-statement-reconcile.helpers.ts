import type { ExtendedPrismaClient } from '../prisma/prisma.service';
import type { BankStatementItem } from './ai-bank-statement.helpers';

export interface ReconcileRate {
  id: string;
  amount: number;
  paidAmount: number;
  condominoLabel: string;
  quarterLabel: string;
}

export interface ReconcileTransaction {
  id: string;
  date: Date;
  amount: number;
}

export interface ReconcileSupplier {
  id: string;
  company: string;
  category: string;
}

export interface ReconcileDeps {
  openRates: ReconcileRate[];
  recentTransactions: ReconcileTransaction[];
  suppliers: ReconcileSupplier[];
}

export interface Reconciliation {
  type: 'rate' | 'transaction' | 'supplier';
  targetId: string;
  confidence: number;
  reason: string;
}

export interface ReconciledBankStatementItem extends BankStatementItem {
  reconciliation: Reconciliation | null;
}

const DAY_MS = 86_400_000;
const TX_DATE_TOLERANCE_DAYS = 2;
const RATE_DELTA_TOLERANCE_RATIO = 0.01;
const SUPPLIER_MIN_NAME_LEN = 3;

function dayKey(d: Date): number {
  return Math.floor(d.getTime() / DAY_MS);
}

function diffDays(a: Date, b: Date): number {
  return Math.abs(dayKey(a) - dayKey(b));
}

function formatIt(d: Date): string {
  return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function matchDuplicateTransaction(item: BankStatementItem, txs: ReconcileTransaction[]): Reconciliation | null {
  const itemDate = new Date(item.date);
  for (const tx of txs) {
    if (diffDays(tx.date, itemDate) > TX_DATE_TOLERANCE_DAYS) {
      continue;
    }
    if (Math.abs(tx.amount - item.amount) < 0.01) {
      return {
        type: 'transaction',
        targetId: tx.id,
        confidence: 0.98,
        reason: `Possibile duplicato di transazione del ${formatIt(tx.date)}`,
      };
    }
  }
  return null;
}

function matchOpenRate(item: BankStatementItem, rates: ReconcileRate[]): Reconciliation | null {
  for (const r of rates) {
    const remaining = r.amount - r.paidAmount;
    if (remaining <= 0) {
      continue;
    }
    const delta = Math.abs(remaining - item.amount);
    if (delta < 0.01) {
      return {
        type: 'rate',
        targetId: r.id,
        confidence: 0.95,
        reason: `Rata ${r.quarterLabel} di ${r.condominoLabel}`,
      };
    }
    if (delta <= remaining * RATE_DELTA_TOLERANCE_RATIO) {
      return {
        type: 'rate',
        targetId: r.id,
        confidence: 0.85,
        reason: `Possibile rata ${r.quarterLabel} di ${r.condominoLabel}`,
      };
    }
  }
  return null;
}

function matchSupplier(item: BankStatementItem, suppliers: ReconcileSupplier[]): Reconciliation | null {
  const desc = item.description.toLowerCase();
  for (const s of suppliers) {
    const company = s.company.toLowerCase();
    if (company.length < SUPPLIER_MIN_NAME_LEN) {
      continue;
    }
    if (!desc.includes(company)) {
      continue;
    }
    const sameCategory = s.category.toLowerCase() === item.category.toLowerCase();
    return {
      type: 'supplier',
      targetId: s.id,
      confidence: sameCategory ? 0.9 : 0.7,
      reason: sameCategory ? `Fornitore ${s.company} (categoria coerente)` : `Fornitore ${s.company}`,
    };
  }
  return null;
}

function pickBestMatch(item: BankStatementItem, deps: ReconcileDeps): Reconciliation | null {
  const duplicate = matchDuplicateTransaction(item, deps.recentTransactions);
  if (duplicate) {
    return duplicate;
  }
  if (item.type === 'entrata') {
    return matchOpenRate(item, deps.openRates);
  }
  return matchSupplier(item, deps.suppliers);
}

export function reconcileItems(items: BankStatementItem[], deps: ReconcileDeps): ReconciledBankStatementItem[] {
  return items.map((item) => ({ ...item, reconciliation: pickBestMatch(item, deps) }));
}

const RECONCILE_LOOKBACK_DAYS = 30;
const RECONCILE_RATE_LIMIT = 200;
const RECONCILE_TX_LIMIT = 500;
const RECONCILE_SUPPLIER_LIMIT = 200;

export async function loadReconcileDeps(prisma: ExtendedPrismaClient, buildingId: string): Promise<ReconcileDeps> {
  const since = new Date();
  since.setDate(since.getDate() - RECONCILE_LOOKBACK_DAYS);
  const [openRates, recentTransactions, suppliers] = await Promise.all([
    prisma.rate.findMany({
      where: { buildingId, status: { not: 'paid' } },
      select: {
        id: true,
        amount: true,
        paidAmount: true,
        year: true,
        quarter: true,
        unit: {
          select: {
            number: true,
            unitCondomini: {
              include: { condomino: { select: { user: { select: { firstName: true, lastName: true } } } } },
            },
          },
        },
      },
      take: RECONCILE_RATE_LIMIT,
    }),
    prisma.transaction.findMany({
      where: { buildingId, isActive: true, date: { gte: since } },
      select: { id: true, date: true, amount: true, type: true },
      take: RECONCILE_TX_LIMIT,
    }),
    prisma.supplier.findMany({
      where: { buildings: { some: { id: buildingId } }, isActive: true },
      select: { id: true, company: true, category: true },
      take: RECONCILE_SUPPLIER_LIMIT,
    }),
  ]);

  return {
    openRates: openRates.map((r) => {
      const titolari = r.unit.unitCondomini
        .map((uc) => `${uc.condomino.user.lastName} ${uc.condomino.user.firstName}`)
        .join(' / ');
      return {
        id: r.id,
        amount: Number(r.amount),
        paidAmount: Number(r.paidAmount),
        condominoLabel: titolari || `Unità ${r.unit.number}`,
        quarterLabel: `${r.quarter.toUpperCase()} ${r.year.toString()}`,
      };
    }),
    recentTransactions: recentTransactions.map((t) => ({
      id: t.id,
      date: t.date,
      amount: t.type === 'uscita' ? -Number(t.amount) : Number(t.amount),
    })),
    suppliers: suppliers.map((s) => ({
      id: s.id,
      company: s.company,
      category: s.category,
    })),
  };
}
