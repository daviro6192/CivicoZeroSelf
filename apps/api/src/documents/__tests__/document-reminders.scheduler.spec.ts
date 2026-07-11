import { addMonths } from '../document-reminders.scheduler';

// local components so the assertions do not depend on the runner timezone
const ymd = (d: Date): string =>
  `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

describe('addMonths', () => {
  it('clamps to the last day when the target month is shorter', () => {
    expect(ymd(addMonths(new Date(2026, 7, 31), 6))).toBe('2027-02-28');
    expect(ymd(addMonths(new Date(2026, 0, 31), 1))).toBe('2026-02-28');
    expect(ymd(addMonths(new Date(2024, 0, 31), 1))).toBe('2024-02-29');
  });

  it('keeps the same day when the target month is long enough', () => {
    expect(ymd(addMonths(new Date(2026, 5, 15), 3))).toBe('2026-09-15');
    expect(ymd(addMonths(new Date(2026, 11, 31), 12))).toBe('2027-12-31');
  });
});
