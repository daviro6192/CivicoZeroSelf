import { day16, naturalDueDate, nextFixedDeadline, computeDueDate } from '../f24.helpers';

describe('f24 due date helpers', () => {
  it('computes the natural due date on the 16th of the following month', () => {
    expect(naturalDueDate(new Date(Date.UTC(2026, 5, 30)))).toEqual(day16(2026, 7));
    expect(naturalDueDate(new Date(Date.UTC(2026, 11, 2)))).toEqual(day16(2027, 1));
  });

  it('defers to the next fixed deadline (16/6 or 16/12)', () => {
    expect(nextFixedDeadline(day16(2026, 2))).toEqual(day16(2026, 6));
    expect(nextFixedDeadline(day16(2026, 6))).toEqual(day16(2026, 6));
    expect(nextFixedDeadline(day16(2026, 7))).toEqual(day16(2026, 12));
    expect(nextFixedDeadline(new Date(Date.UTC(2026, 11, 17)))).toEqual(day16(2027, 6));
  });

  it('uses the natural deadline above threshold and the fixed one below', () => {
    const paymentDate = new Date(Date.UTC(2026, 5, 30));
    expect(computeDueDate(paymentDate, true)).toEqual(day16(2026, 7));
    expect(computeDueDate(paymentDate, false)).toEqual(day16(2026, 12));
  });
});
