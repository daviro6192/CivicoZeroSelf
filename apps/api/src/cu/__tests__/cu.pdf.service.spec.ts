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
import { CuPdfService } from '../cu.pdf.service';

describe('CuPdfService', () => {
  it('renders the certification to a buffer', async () => {
    const service = new CuPdfService();
    const buffer = await service.generateBuffer(
      {
        year: 2026,
        buildingName: 'QA Olimpo',
        buildingCf: '97110020155',
        supplierName: 'Studio Verdi',
        supplierCf: '',
        supplierPiva: '99887766554',
        grossAmount: 1500,
        withholdingAmount: 300,
      },
      'Studio Rossi',
    );
    expect(buffer.toString()).toBe('fake-pdf');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });
});
