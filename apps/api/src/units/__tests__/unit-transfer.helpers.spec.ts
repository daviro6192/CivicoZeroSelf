import { shouldTransferRate, splitRateIdsByTransfer } from '../unit-transfer.helpers';

describe('unit-transfer helpers', () => {
  const transferDate = new Date('2026-04-15');

  describe('shouldTransferRate', () => {
    it('returns true for unpaid rate with due date after transfer', () => {
      const rate = { id: 'r1', dueDate: new Date('2026-06-30'), status: 'unpaid' };
      expect(shouldTransferRate(rate, transferDate)).toBe(true);
    });

    it('returns true for due_soon rate with due date on transfer date', () => {
      const rate = { id: 'r1', dueDate: new Date('2026-04-15'), status: 'due_soon' };
      expect(shouldTransferRate(rate, transferDate)).toBe(true);
    });

    it('returns false for paid rate regardless of due date', () => {
      const rate = { id: 'r1', dueDate: new Date('2026-06-30'), status: 'paid' };
      expect(shouldTransferRate(rate, transferDate)).toBe(false);
    });

    it('returns false for partially_paid rate', () => {
      const rate = { id: 'r1', dueDate: new Date('2026-06-30'), status: 'partially_paid' };
      expect(shouldTransferRate(rate, transferDate)).toBe(false);
    });

    it('returns false for unpaid rate with due date before transfer', () => {
      const rate = { id: 'r1', dueDate: new Date('2026-03-31'), status: 'unpaid' };
      expect(shouldTransferRate(rate, transferDate)).toBe(false);
    });
  });

  describe('splitRateIdsByTransfer', () => {
    it('splits rates into toTransfer and keep buckets', () => {
      const rates = [
        { id: 'r1', dueDate: new Date('2026-03-31'), status: 'unpaid' }, // keep (past)
        { id: 'r2', dueDate: new Date('2026-06-30'), status: 'unpaid' }, // transfer
        { id: 'r3', dueDate: new Date('2026-06-30'), status: 'paid' }, // keep (paid)
        { id: 'r4', dueDate: new Date('2026-09-30'), status: 'due_soon' }, // transfer
        { id: 'r5', dueDate: new Date('2026-12-31'), status: 'partially_paid' }, // keep (partial)
      ];
      const result = splitRateIdsByTransfer(rates, transferDate);
      expect(result.toTransfer).toEqual(['r2', 'r4']);
      expect(result.keep).toEqual(['r1', 'r3', 'r5']);
    });

    it('returns empty buckets for empty input', () => {
      const result = splitRateIdsByTransfer([], transferDate);
      expect(result.toTransfer).toEqual([]);
      expect(result.keep).toEqual([]);
    });
  });
});
