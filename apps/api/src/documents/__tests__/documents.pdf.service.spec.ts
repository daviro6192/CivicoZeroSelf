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
  RegistroType: {},
}));

import { DocumentsPdfService, type RegistroEntry } from '../documents.pdf.service';
import { renderToBuffer } from '@react-pdf/renderer';

const BUILDING = { name: 'Aurora', address: 'Via Roma 1', city: 'Milano', cap: '20100' };

describe('DocumentsPdfService', () => {
  let service: DocumentsPdfService;

  beforeEach(() => {
    service = new DocumentsPdfService();
    (renderToBuffer as jest.Mock).mockClear();
  });

  it('generates verbali registro pdf', async () => {
    const rows: RegistroEntry[] = [
      { date: new Date('2026-01-15'), name: 'Verbale 1', category: 'verbale', uploaderName: 'Mario' },
    ];
    await service.generate('verbali', BUILDING, rows, 'Studio');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });

  it('generates pdf with empty rows', async () => {
    await service.generate('contabilita', BUILDING, [], 'Studio');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });

  it('generates nomine registro pdf', async () => {
    await service.generate('nomine', BUILDING, [], 'Studio');
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });
});
