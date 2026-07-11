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

import { CondominiPdfService } from '../condomini.pdf.service';
import { renderToBuffer } from '@react-pdf/renderer';

const BUILDING = { name: 'Aurora', address: 'Via Roma 1', city: 'Milano', cap: '20100' };
const ROW = {
  lastName: 'Rossi',
  firstName: 'Mario',
  unitNumber: '1A',
  millesimi: 100,
};

describe('CondominiPdfService', () => {
  let service: CondominiPdfService;

  beforeEach(() => {
    service = new CondominiPdfService();
    (renderToBuffer as jest.Mock).mockClear();
  });

  it('generates pdf for rows', async () => {
    await service.generate(BUILDING, [ROW], 'Studio');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });

  it('generates pdf with empty rows', async () => {
    await service.generate(BUILDING, [], 'Studio');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });
});
