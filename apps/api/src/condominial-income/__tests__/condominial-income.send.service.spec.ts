jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('../../email/templates/render', () => ({
  renderSimpleNotification: jest.fn(() => Promise.resolve('<html>redditi</html>')),
}));

import { CondominialIncomeSendService } from '../condominial-income.send.service';

const CONTEXT = {
  building: { id: 'b1', name: 'QA Olimpo', cf: '97110020155', studioName: 'Studio Rossi' },
  totalIncome: 1200,
  rows: [
    {
      unitId: 'u1',
      unitNumber: 'A1',
      condominoName: 'Mario Rossi',
      condominoCf: 'RSSMRA80A01H501U',
      hasEmail: true,
      email: 'mario@example.com',
      millesimi: 600,
      quota: 720,
      taxable: true,
    },
    {
      unitId: 'u2',
      unitNumber: 'A2',
      condominoName: '',
      hasEmail: false,
      millesimi: 400,
      quota: 480,
      taxable: true,
    },
  ],
};

function createMocks() {
  return {
    incomeService: { getLetterContext: jest.fn(() => Promise.resolve(CONTEXT)) },
    pdfService: { generateBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))) },
    emailQueue: { enqueue: jest.fn(() => Promise.resolve('job1')) },
  };
}

describe('CondominialIncomeSendService', () => {
  let service: CondominialIncomeSendService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new CondominialIncomeSendService(
      mocks.incomeService as never,
      mocks.pdfService as never,
      mocks.emailQueue as never,
    );
  });

  it('emails the letters with the pdf attached, skipping units without email', async () => {
    const result = await service.sendAll('st1', { buildingId: 'b1', year: 2026 });
    expect(result).toEqual({ sent: 1, skipped: 1 });
    const job = (mocks.emailQueue.enqueue as jest.Mock).mock.calls[0][0] as {
      to: string;
      subject: string;
      attachments: { filename: string; contentType: string }[];
    };
    expect(job.to).toBe('mario@example.com');
    expect(job.subject).toContain('Certificazione redditi parti comuni 2026');
    expect(job.attachments[0]).toEqual(
      expect.objectContaining({ filename: 'redditi-parti-comuni-2026.pdf', contentType: 'application/pdf' }),
    );
    const letter = (mocks.pdfService.generateBuffer as jest.Mock).mock.calls[0][0] as { quota: number };
    expect(letter.quota).toBe(720);
  });

  it('counts suppressed emails as skipped', async () => {
    (mocks.emailQueue.enqueue as jest.Mock).mockResolvedValueOnce(null);
    const result = await service.sendAll('st1', { buildingId: 'b1', year: 2026 });
    expect(result).toEqual({ sent: 0, skipped: 2 });
  });
});
