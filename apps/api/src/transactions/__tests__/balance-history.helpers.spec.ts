import {
  computeHistoryRangeStart,
  aggregateTransactions,
  buildHistory,
  buildYearlyBreakdown,
} from '../balance-history.helpers';

describe('balance-history helpers', () => {
  describe('computeHistoryRangeStart', () => {
    it('returns the earlier of month range start and year range start', () => {
      const result = computeHistoryRangeStart(2026, 4, 3, 2);
      expect(result.toISOString()).toBe('2025-01-01T00:00:00.000Z');
    });

    it('returns month range start when months go back further than years', () => {
      const result = computeHistoryRangeStart(2026, 4, 24, 1);
      expect(result.toISOString()).toBe('2024-05-01T00:00:00.000Z');
    });
  });

  describe('aggregateTransactions', () => {
    it('groups income and expenses by month and year', () => {
      const { monthlyDelta, yearlyTotals } = aggregateTransactions([
        { date: new Date('2026-03-10'), amount: 2000, type: 'entrata' },
        { date: new Date('2026-03-20'), amount: 500, type: 'uscita' },
        { date: new Date('2025-06-10'), amount: 1000, type: 'entrata' },
      ]);

      expect(monthlyDelta.get('2026-3')).toBe(1500);
      expect(monthlyDelta.get('2025-6')).toBe(1000);
      expect(yearlyTotals.get(2026)).toEqual({ income: 2000, expenses: 500 });
      expect(yearlyTotals.get(2025)).toEqual({ income: 1000, expenses: 0 });
    });

    it('returns empty maps for empty input', () => {
      const { monthlyDelta, yearlyTotals } = aggregateTransactions([]);
      expect(monthlyDelta.size).toBe(0);
      expect(yearlyTotals.size).toBe(0);
    });
  });

  describe('buildHistory', () => {
    it('computes balance at end of each month working backwards', () => {
      const monthlyDelta = new Map<string, number>([
        ['2026-4', -500],
        ['2026-3', 2000],
      ]);
      const history = buildHistory({
        currentBalance: 10000,
        months: 3,
        currentYear: 2026,
        currentMonth: 4,
        monthlyDelta,
      });

      expect(history).toEqual([
        { year: 2026, month: 2, value: 8500 },
        { year: 2026, month: 3, value: 10500 },
        { year: 2026, month: 4, value: 10000 },
      ]);
    });

    it('returns flat history when no deltas exist', () => {
      const history = buildHistory({
        currentBalance: 5000,
        months: 2,
        currentYear: 2026,
        currentMonth: 4,
        monthlyDelta: new Map(),
      });

      expect(history).toEqual([
        { year: 2026, month: 3, value: 5000 },
        { year: 2026, month: 4, value: 5000 },
      ]);
    });
  });

  describe('buildYearlyBreakdown', () => {
    it('returns breakdown ordered oldest to newest', () => {
      const yearlyTotals = new Map([
        [2025, { income: 3000, expenses: 1500 }],
        [2026, { income: 2000, expenses: 500 }],
      ]);

      const breakdown = buildYearlyBreakdown(2, 2026, yearlyTotals);

      expect(breakdown).toEqual([
        { year: 2025, income: 3000, expenses: 1500 },
        { year: 2026, income: 2000, expenses: 500 },
      ]);
    });

    it('fills missing years with zeros', () => {
      const breakdown = buildYearlyBreakdown(3, 2026, new Map());
      expect(breakdown).toEqual([
        { year: 2024, income: 0, expenses: 0 },
        { year: 2025, income: 0, expenses: 0 },
        { year: 2026, income: 0, expenses: 0 },
      ]);
    });
  });
});
