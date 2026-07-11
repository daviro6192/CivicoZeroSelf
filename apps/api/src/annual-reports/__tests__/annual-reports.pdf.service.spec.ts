jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('@civicozero/shared', () => ({
  formatDate: jest.fn(() => '01/01/2026'),
}));

import { AnnualReportPdfService } from '../annual-reports.pdf.service';
import { renderToBuffer } from '@react-pdf/renderer';

const BUILDING = { name: 'Aurora', address: 'Via Roma 1', city: 'Milano', cap: '20100' };
const BASE_REPORT = {
  year: 2025,
  status: 'draft',
  totalIncome: 50000,
  totalExpenses: 45000,
  balance: 5000,
  expenseCategories: [{ category: 'Manutenzione', amount: 20000 }],
};

describe('AnnualReportPdfService', () => {
  let service: AnnualReportPdfService;

  beforeEach(() => {
    service = new AnnualReportPdfService();
    (renderToBuffer as jest.Mock).mockClear();
  });

  it('returns a readable stream backed by a buffer', async () => {
    const stream = await service.generate(BUILDING, BASE_REPORT, 'Studio Test');
    expect(stream).toBeDefined();
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });

  it('renders budget comparison when provided', async () => {
    const report = {
      ...BASE_REPORT,
      budgetComparison: {
        lines: [{ category: 'Manutenzione', budgeted: 25000, actual: 20000, difference: -5000 }],
        totalBudgeted: 25000,
        totalActual: 20000,
        totalDifference: -5000,
      },
    };
    await service.generate(BUILDING, report, 'Studio Test');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });

  it('renders explanatory notes when provided', async () => {
    const report = { ...BASE_REPORT, explanatoryNotes: 'Note esplicative di test' };
    await service.generate(BUILDING, report, 'Studio Test');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });

  it('handles empty expense categories', async () => {
    const report = { ...BASE_REPORT, expenseCategories: [] };
    await service.generate(BUILDING, report, 'Studio Test');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });
});
