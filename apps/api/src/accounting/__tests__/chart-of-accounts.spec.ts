import { DEFAULT_CHART, ACCOUNT_CODES, chartCodes } from '../chart-of-accounts';

describe('chart of accounts template', () => {
  it('has unique codes across the whole chart', () => {
    const codes = chartCodes(DEFAULT_CHART);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('has the five root account types', () => {
    expect(DEFAULT_CHART.map((group) => group.type)).toEqual(['asset', 'liability', 'equity', 'income', 'expense']);
  });

  it('every group has at least one child', () => {
    for (const group of DEFAULT_CHART) {
      expect(group.children.length).toBeGreaterThan(0);
    }
  });

  it('children codes are prefixed with the group code', () => {
    for (const group of DEFAULT_CHART) {
      for (const child of group.children) {
        expect(child.code.startsWith(`${group.code}.`)).toBe(true);
      }
    }
  });

  it('all well-known account codes exist in the chart', () => {
    const codes = new Set(chartCodes(DEFAULT_CHART));
    for (const code of Object.values(ACCOUNT_CODES)) {
      expect(codes.has(code)).toBe(true);
    }
  });
});
