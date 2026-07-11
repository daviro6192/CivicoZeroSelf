import { mapToResponse, AnnualReportWithCategories } from '../annual-reports.mappers';
import { BudgetComparisonResponseDto, BudgetComparisonLineDto } from '@civicozero/shared';

const baseReport: AnnualReportWithCategories = {
  id: 'ar1',
  buildingId: 'b1',
  year: 2025,
  status: 'draft',
  totalIncome: 10000 as never,
  totalExpenses: 8000 as never,
  balance: 2000 as never,
  explanatoryNotes: 'note',
  aiSummary: null,
  assemblyId: null,
  createdAt: new Date('2025-12-31T00:00:00Z'),
  expenseCategories: [
    { id: 'c1', annualReportId: 'ar1', category: 'pulizie', amount: 3000 as never },
    { id: 'c2', annualReportId: 'ar1', category: 'energia', amount: 5000 as never },
  ],
};

describe('annual-reports mappers', () => {
  it('maps decimals to numbers', () => {
    const dto = mapToResponse(baseReport);
    expect(dto.totalIncome).toBe(10000);
    expect(dto.totalExpenses).toBe(8000);
    expect(dto.balance).toBe(2000);
    expect(dto.expensesByCategory).toHaveLength(2);
    expect(dto.expensesByCategory?.[0]?.amount).toBe(3000);
  });

  it('maps null fields to undefined', () => {
    const dto = mapToResponse(baseReport);
    expect(dto.aiSummary).toBeUndefined();
    expect(dto.assemblyId).toBeUndefined();
  });

  it('includes budget comparison when provided', () => {
    const comparison = new BudgetComparisonResponseDto();
    comparison.buildingId = 'b1';
    comparison.year = 2025;
    comparison.totalBudgeted = 9000;
    comparison.totalActual = 8000;
    comparison.totalDifference = -1000;
    const line = new BudgetComparisonLineDto();
    line.category = 'pulizie';
    line.budgeted = 3500;
    line.actual = 3000;
    line.difference = -500;
    comparison.lines = [line];

    const dto = mapToResponse(baseReport, comparison);
    expect(dto.budgetComparison).toBeDefined();
    expect(dto.budgetComparison?.totalDifference).toBe(-1000);
  });
});
