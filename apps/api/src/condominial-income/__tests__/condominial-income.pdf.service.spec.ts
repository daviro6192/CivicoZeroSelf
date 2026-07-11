jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('@civicozero/shared', () => ({
  formatDate: jest.fn(() => '03/07/2026'),
}));

import { renderToBuffer } from '@react-pdf/renderer';
import { CondominialIncomePdfService } from '../condominial-income.pdf.service';

describe('CondominialIncomePdfService', () => {
  it('renders the income letter to a buffer', async () => {
    const service = new CondominialIncomePdfService();
    const buffer = await service.generateBuffer(
      {
        year: 2026,
        buildingName: 'QA Olimpo',
        buildingCf: '97110020155',
        condominoName: 'Mario Rossi',
        condominoCf: 'RSSMRA80A01H501U',
        unitNumber: 'A1',
        millesimi: 600,
        totalIncome: 1200,
        quota: 720,
        taxable: true,
        threshold: 25.82,
      },
      'Studio Rossi',
    );
    expect(buffer.toString()).toBe('fake-pdf');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });
});
