import {
  classifyStatus,
  calculateDaysOverdue,
  calculateOwedFromRate,
  isOverdueUnpaid,
  aggregateCondominoDelinquency,
} from '../delinquencies.helpers';

describe('delinquencies helpers', () => {
  describe('classifyStatus', () => {
    it('returns due_soon for less than 30 days', () => {
      expect(classifyStatus(0)).toBe('due_soon');
      expect(classifyStatus(15)).toBe('due_soon');
      expect(classifyStatus(29)).toBe('due_soon');
    });

    it('returns delinquent for 30 to 89 days', () => {
      expect(classifyStatus(30)).toBe('delinquent');
      expect(classifyStatus(60)).toBe('delinquent');
      expect(classifyStatus(89)).toBe('delinquent');
    });

    it('returns critical for 90 days or more', () => {
      expect(classifyStatus(90)).toBe('critical');
      expect(classifyStatus(180)).toBe('critical');
    });
  });

  describe('calculateDaysOverdue', () => {
    it('returns positive days when due date is in the past', () => {
      expect(calculateDaysOverdue(new Date('2026-04-01'), new Date('2026-04-10'))).toBe(9);
    });

    it('returns 0 when due date is today', () => {
      expect(calculateDaysOverdue(new Date('2026-04-10'), new Date('2026-04-10'))).toBe(0);
    });

    it('returns negative days when due date is in the future', () => {
      expect(calculateDaysOverdue(new Date('2026-04-20'), new Date('2026-04-10'))).toBe(-10);
    });

    it('ignores time component', () => {
      expect(calculateDaysOverdue(new Date('2026-04-01T23:59:59Z'), new Date('2026-04-02T00:00:01Z'))).toBe(1);
    });
  });

  describe('calculateOwedFromRate', () => {
    it('computes amount minus paid plus interest', () => {
      const rate = { amount: 500, paidAmount: 100, lateInterestAmount: 20, dueDate: new Date(), status: 'unpaid' };
      expect(calculateOwedFromRate(rate)).toBe(420);
    });

    it('accepts decimal-like objects by coercing to number', () => {
      const rate = {
        amount: { toString: () => '500' } as unknown,
        paidAmount: { toString: () => '0' } as unknown,
        lateInterestAmount: { toString: () => '10' } as unknown,
        dueDate: new Date(),
        status: 'unpaid',
      };
      expect(calculateOwedFromRate(rate)).toBe(510);
    });
  });

  describe('isOverdueUnpaid', () => {
    const today = new Date('2026-04-10');

    it('returns true for unpaid past due with positive owed', () => {
      const rate = {
        amount: 500,
        paidAmount: 0,
        lateInterestAmount: 0,
        dueDate: new Date('2026-03-01'),
        status: 'unpaid',
      };
      expect(isOverdueUnpaid(rate, today)).toBe(true);
    });

    it('returns false for paid rates', () => {
      const rate = {
        amount: 500,
        paidAmount: 500,
        lateInterestAmount: 0,
        dueDate: new Date('2026-03-01'),
        status: 'paid',
      };
      expect(isOverdueUnpaid(rate, today)).toBe(false);
    });

    it('returns false for future due dates', () => {
      const rate = {
        amount: 500,
        paidAmount: 0,
        lateInterestAmount: 0,
        dueDate: new Date('2026-05-01'),
        status: 'unpaid',
      };
      expect(isOverdueUnpaid(rate, today)).toBe(false);
    });

    it('returns false when fully paid via partial with interest coverage', () => {
      const rate = {
        amount: 500,
        paidAmount: 510,
        lateInterestAmount: 10,
        dueDate: new Date('2026-03-01'),
        status: 'partially_paid',
      };
      expect(isOverdueUnpaid(rate, today)).toBe(false);
    });
  });

  describe('aggregateCondominoDelinquency', () => {
    const today = new Date('2026-04-10');

    it('returns null for empty rates', () => {
      expect(aggregateCondominoDelinquency([], today)).toBeNull();
    });

    it('returns null when all rates are paid', () => {
      const rates = [
        { amount: 500, paidAmount: 500, lateInterestAmount: 0, dueDate: new Date('2026-03-01'), status: 'paid' },
      ];
      expect(aggregateCondominoDelinquency(rates, today)).toBeNull();
    });

    it('sums owed and finds max days overdue', () => {
      const rates = [
        { amount: 500, paidAmount: 0, lateInterestAmount: 0, dueDate: new Date('2026-04-01'), status: 'unpaid' }, // 9 days
        { amount: 800, paidAmount: 200, lateInterestAmount: 20, dueDate: new Date('2026-01-01'), status: 'unpaid' }, // 99 days
        { amount: 300, paidAmount: 300, lateInterestAmount: 0, dueDate: new Date('2026-02-01'), status: 'paid' }, // skip
      ];
      const result = aggregateCondominoDelinquency(rates, today);
      expect(result).not.toBeNull();
      expect(result?.totalOwed).toBe(1120);
      expect(result?.maxDaysOverdue).toBe(99);
      expect(result?.monthsOverdue).toBe(3);
      expect(result?.status).toBe('critical');
      expect(result?.unpaidRatesCount).toBe(2);
    });

    it('classifies as due_soon when max is under 30 days', () => {
      const rates = [
        { amount: 500, paidAmount: 0, lateInterestAmount: 0, dueDate: new Date('2026-04-05'), status: 'unpaid' },
      ];
      const result = aggregateCondominoDelinquency(rates, today);
      expect(result?.status).toBe('due_soon');
      expect(result?.monthsOverdue).toBe(0);
    });

    it('classifies as delinquent when max is 30 to 89 days', () => {
      const rates = [
        { amount: 500, paidAmount: 0, lateInterestAmount: 0, dueDate: new Date('2026-03-01'), status: 'unpaid' }, // 40 days
      ];
      const result = aggregateCondominoDelinquency(rates, today);
      expect(result?.status).toBe('delinquent');
      expect(result?.monthsOverdue).toBe(1);
    });
  });
});
