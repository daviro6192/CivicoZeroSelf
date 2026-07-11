import { DelinquencyStatus } from '@civicozero/shared';

export interface RateForDelinquency {
  amount: unknown;
  paidAmount: unknown;
  lateInterestAmount: unknown;
  dueDate: Date;
  status: string;
}

export interface CondominoAggregate {
  totalOwed: number;
  maxDaysOverdue: number;
  monthsOverdue: number;
  status: DelinquencyStatus;
  unpaidRatesCount: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function classifyStatus(daysOverdue: number): DelinquencyStatus {
  if (daysOverdue >= 90) {
    return 'critical';
  }
  if (daysOverdue >= 30) {
    return 'delinquent';
  }
  return 'due_soon';
}

export function calculateDaysOverdue(dueDate: Date, today: Date): number {
  const dueMs = Date.UTC(dueDate.getUTCFullYear(), dueDate.getUTCMonth(), dueDate.getUTCDate());
  const todayMs = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.floor((todayMs - dueMs) / MS_PER_DAY);
}

export function calculateOwedFromRate(rate: RateForDelinquency): number {
  const amount = Number(rate.amount);
  const paid = Number(rate.paidAmount);
  const interest = Number(rate.lateInterestAmount);
  return amount - paid + interest;
}

export function isOverdueUnpaid(rate: RateForDelinquency, today: Date): boolean {
  if (rate.status === 'paid') {
    return false;
  }
  const daysOverdue = calculateDaysOverdue(rate.dueDate, today);
  if (daysOverdue < 0) {
    return false;
  }
  const owed = calculateOwedFromRate(rate);
  return owed > 0;
}

export function aggregateCondominoDelinquency(rates: RateForDelinquency[], today: Date): CondominoAggregate | null {
  const overdue = rates.filter((r) => isOverdueUnpaid(r, today));
  if (overdue.length === 0) {
    return null;
  }

  let totalOwed = 0;
  let maxDaysOverdue = 0;
  for (const rate of overdue) {
    totalOwed += calculateOwedFromRate(rate);
    const days = calculateDaysOverdue(rate.dueDate, today);
    if (days > maxDaysOverdue) {
      maxDaysOverdue = days;
    }
  }

  if (totalOwed <= 0) {
    return null;
  }

  return {
    totalOwed,
    maxDaysOverdue,
    monthsOverdue: Math.floor(maxDaysOverdue / 30),
    status: classifyStatus(maxDaysOverdue),
    unpaidRatesCount: overdue.length,
  };
}
