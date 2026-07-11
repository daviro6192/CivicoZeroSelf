import { BalanceHistoryEntryDto, YearlyBreakdownDto } from '@civicozero/shared';

export interface BalanceHistoryTransaction {
  date: Date;
  amount: unknown;
  type: string;
}

export interface MonthlyDeltaMap {
  monthlyDelta: Map<string, number>;
  yearlyTotals: Map<number, { income: number; expenses: number }>;
}

export function computeHistoryRangeStart(
  currentYear: number,
  currentMonth: number,
  months: number,
  years: number,
): Date {
  const monthRangeStart = new Date(Date.UTC(currentYear, currentMonth - 1 - (months - 1), 1));
  const yearRangeStart = new Date(Date.UTC(currentYear - (years - 1), 0, 1));
  return monthRangeStart < yearRangeStart ? monthRangeStart : yearRangeStart;
}

export function aggregateTransactions(txs: BalanceHistoryTransaction[]): MonthlyDeltaMap {
  const monthlyDelta = new Map<string, number>();
  const yearlyTotals = new Map<number, { income: number; expenses: number }>();

  for (const tx of txs) {
    const y = tx.date.getUTCFullYear();
    const m = tx.date.getUTCMonth() + 1;
    const amount = Number(tx.amount);
    const isIncome = tx.type === 'entrata';
    const signed = isIncome ? amount : -amount;
    const key = `${String(y)}-${String(m)}`;

    monthlyDelta.set(key, (monthlyDelta.get(key) ?? 0) + signed);

    const yt = yearlyTotals.get(y) ?? { income: 0, expenses: 0 };
    if (isIncome) {
      yt.income += amount;
    } else {
      yt.expenses += amount;
    }
    yearlyTotals.set(y, yt);
  }

  return { monthlyDelta, yearlyTotals };
}

export function buildHistory(args: {
  currentBalance: number;
  months: number;
  currentYear: number;
  currentMonth: number;
  monthlyDelta: Map<string, number>;
}): BalanceHistoryEntryDto[] {
  const { currentBalance, months, currentYear, currentMonth, monthlyDelta } = args;
  const history: BalanceHistoryEntryDto[] = new Array(months) as BalanceHistoryEntryDto[];
  let runningBalance = currentBalance;
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(currentYear, currentMonth - 1 - (months - 1 - i), 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    history[i] = { year: y, month: m, value: runningBalance };
    runningBalance -= monthlyDelta.get(`${String(y)}-${String(m)}`) ?? 0;
  }
  return history;
}

export function buildYearlyBreakdown(
  years: number,
  currentYear: number,
  yearlyTotals: Map<number, { income: number; expenses: number }>,
): YearlyBreakdownDto[] {
  const breakdown: YearlyBreakdownDto[] = [];
  for (let i = years - 1; i >= 0; i--) {
    const y = currentYear - i;
    const t = yearlyTotals.get(y) ?? { income: 0, expenses: 0 };
    breakdown.push({ year: y, income: t.income, expenses: t.expenses });
  }
  return breakdown;
}
