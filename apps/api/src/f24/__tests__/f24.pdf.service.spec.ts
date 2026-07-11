jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('@civicozero/shared', () => ({
  formatDate: jest.fn(() => '16/08/2026'),
}));

import { renderToBuffer } from '@react-pdf/renderer';
import { F24PdfService } from '../f24.pdf.service';

const BUILDING = { name: 'QA Olimpo', address: 'Via Olimpo 1', city: 'Milano', cap: '20100', cf: '97110020155' };
const DATA = {
  dueDate: '2026-08-16',
  totalAmount: 240,
  lines: [{ codiceTributo: '1040', referenceMonth: 6, referenceYear: 2026, amount: 240 }],
};

describe('F24PdfService', () => {
  it('renders the f24 document to a buffer', async () => {
    const service = new F24PdfService();
    const buffer = await service.generateBuffer(BUILDING, DATA, 'Studio Rossi');
    expect(buffer.toString()).toBe('fake-pdf');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });
});
