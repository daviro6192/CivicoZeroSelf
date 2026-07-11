jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('../../documents/file-crypto', () => ({
  encryptBuffer: jest.fn((buffer: Buffer) => buffer),
}));

import { finalizeF24 } from '../f24.archive';

const MOCK_F24 = {
  id: 'f1',
  buildingId: 'b1',
  dueDate: new Date(Date.UTC(2026, 7, 16)),
  state: 'to_download',
  totalAmount: 240,
  paidAt: null,
  tracciato: null,
  pdfDocumentId: null,
  createdAt: new Date('2026-07-03T10:00:00Z'),
  building: { name: 'QA Olimpo' },
  lines: [{ codiceTributo: '1040', referenceMonth: 6, referenceYear: 2026, amount: 240 }],
  _count: { withholdingDebts: 1 },
};

const BUILDING = {
  id: 'b1',
  name: 'QA Olimpo',
  address: 'Via Olimpo 1',
  city: 'Milano',
  cap: '20100',
  cf: '97110020155',
  studioId: 'st1',
  studio: { name: 'Studio Rossi' },
};

function createMocks() {
  return {
    prisma: {
      client: {
        f24Model: {
          findUniqueOrThrow: jest.fn(() => Promise.resolve(MOCK_F24)),
          update: jest.fn(() => Promise.resolve({ ...MOCK_F24, pdfDocumentId: 'doc1', tracciato: 'X' })),
        },
        document: { create: jest.fn(() => Promise.resolve({})) },
      },
    },
    storage: {
      put: jest.fn(() => Promise.resolve()),
      delete: jest.fn(() => Promise.resolve()),
    },
    pdf: { generateBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))) },
  };
}

describe('finalizeF24', () => {
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
  });

  it('archives the pdf and stores the tracciato on the record', async () => {
    const result = await finalizeF24(mocks as never, 'f1', BUILDING, 'u1');
    expect(mocks.pdf.generateBuffer).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'QA Olimpo', cf: '97110020155' }),
      expect.objectContaining({ dueDate: '2026-08-16', totalAmount: 240 }),
      'Studio Rossi',
    );
    expect(mocks.storage.put).toHaveBeenCalledTimes(1);
    const documentData = (mocks.prisma.client.document.create as jest.Mock).mock.calls[0][0] as {
      data: { type: string; buildingId: string; uploadedById: string };
    };
    expect(documentData.data.type).toBe('application/pdf');
    expect(documentData.data.buildingId).toBe('b1');
    expect(documentData.data.uploadedById).toBe('u1');
    const update = (mocks.prisma.client.f24Model.update as jest.Mock).mock.calls[0][0] as {
      data: { pdfDocumentId: string; tracciato: string };
    };
    expect(update.data.pdfDocumentId).toBeDefined();
    expect(update.data.tracciato).toContain('ERARIO;1040;0006;2026;240.00');
    expect(result.pdfDocumentId).toBe('doc1');
  });

  it('cleans up the stored file when the document creation fails', async () => {
    (mocks.prisma.client.document.create as jest.Mock).mockRejectedValueOnce(new Error('db down'));
    await expect(finalizeF24(mocks as never, 'f1', BUILDING, 'u1')).rejects.toThrow('db down');
    expect(mocks.storage.delete).toHaveBeenCalledTimes(1);
  });
});
