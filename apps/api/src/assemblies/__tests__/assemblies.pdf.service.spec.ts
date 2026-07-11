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

import { AssembliesPdfService, type ConvocationData, type MinutesData } from '../assemblies.pdf.service';
import { renderToBuffer } from '@react-pdf/renderer';

const STUDIO = { name: 'Studio Test' };
const BUILDING = { name: 'Aurora', address: 'Via Roma 1', city: 'Milano', cap: '20100' };

const MINUTES: MinutesData = {
  title: 'Verbale',
  date: '2026-05-10',
  time: '18:00',
  location: 'Sede',
  convocation: 'first',
  quorumReached: true,
  presentMillesimi: 800,
  totalMillesimi: 1000,
  agendaItems: [{ order: 1, title: 'Approvazione bilancio', discussion: 'Discussione punto 1' }],
  participants: [{ name: 'Mario Rossi', millesimi: 500, present: true }],
  resolutions: [
    { title: 'Approvazione bilancio', approved: true, votesFor: 8, votesAgainst: 2, majorityType: 'qualificata' },
  ],
};

describe('AssembliesPdfService', () => {
  let service: AssembliesPdfService;
  const prismaMock = {
    client: { assemblyAttachment: { findMany: jest.fn(() => Promise.resolve([])) } },
  };
  const documentsServiceMock = {
    downloadForStudio: jest.fn(() =>
      Promise.resolve({ buffer: Buffer.alloc(0), mimeType: 'application/pdf', name: 'x' }),
    ),
  };

  beforeEach(() => {
    service = new AssembliesPdfService(prismaMock as never, documentsServiceMock as never);
    (renderToBuffer as jest.Mock).mockClear();
  });

  it('generates convocation', async () => {
    const data: ConvocationData = {
      title: 'Assemblea ordinaria',
      date: '2026-05-10',
      time: '18:00',
      location: 'Sede del condominio',
      agendaItems: [{ order: 1, title: 'Approvazione bilancio' }],
    };
    await service.generateConvocation(STUDIO, BUILDING, data);
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });

  it('generates minutes', async () => {
    await service.generateMinutes(STUDIO, BUILDING, MINUTES);
    expect(renderToBuffer).toHaveBeenCalledTimes(1);
  });

  it('excludes generated minutes (category verbale) when merging attachments', async () => {
    await service.generateMinutesBuffer(STUDIO, BUILDING, MINUTES, 'assembly-1');
    const findMany = prismaMock.client.assemblyAttachment.findMany as jest.Mock;
    const where = findMany.mock.calls.at(-1)?.[0]?.where;
    expect(where.assemblyId).toBe('assembly-1');
    // a previously archived verbale must not be re-appended inside the new one (#648)
    expect(where.document).toEqual({ category: { not: 'verbale' } });
  });
});
