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

import { QuadroAcPdfService, toPdfData } from '../quadro-ac.pdf.service';

const REPORT = {
  year: 2026,
  threshold: 258.23,
  buildings: [
    {
      buildingId: 'b1',
      buildingName: 'QA Olimpo',
      rows: [{ supplierId: 's1', supplierName: 'Pulizie', supplierPiva: '123', supplierCf: undefined, total: 600 }],
    },
  ],
};

describe('QuadroAcPdfService', () => {
  it('maps the report and renders the pdf', async () => {
    const data = toPdfData(REPORT);
    expect(data.buildings[0]?.rows[0]).toEqual({ supplierName: 'Pulizie', fiscalId: '123', total: 600 });
    const service = new QuadroAcPdfService();
    const buffer = await service.generateBuffer(REPORT, 'Studio Rossi');
    expect(buffer.toString()).toBe('fake-pdf');
  });
});
