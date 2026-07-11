jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('../../email/templates/render', () => ({
  renderSimpleNotification: jest.fn(() => Promise.resolve('<html>cu</html>')),
}));

import { CuSendService } from '../cu.send.service';

const ROWS = [
  { id: 'cu1', supplierId: 's1', supplierEmail: 'v@example.com', sentAt: undefined, year: 2026 },
  { id: 'cu2', supplierId: 's2', supplierEmail: undefined, sentAt: undefined, year: 2026 },
  { id: 'cu3', supplierId: 's3', supplierEmail: 'x@example.com', sentAt: '2026-01-01T00:00:00Z', year: 2026 },
];

function createMocks() {
  return {
    cuService: {
      list: jest.fn(() => Promise.resolve(ROWS)),
      getPdfData: jest.fn(() =>
        Promise.resolve({
          data: { year: 2026, buildingName: 'QA Olimpo', grossAmount: 1500, withholdingAmount: 300 },
          studioName: 'Studio Rossi',
        }),
      ),
    },
    pdfService: { generateBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))) },
    emailQueue: { enqueue: jest.fn(() => Promise.resolve('job1')) },
    prisma: {
      client: {
        cuCertification: {
          findUniqueOrThrow: jest.fn(() => Promise.resolve({ id: 'cu1', supplier: { email: 'v@example.com' } })),
          update: jest.fn(() => Promise.resolve({})),
        },
      },
    },
  };
}

describe('CuSendService', () => {
  let service: CuSendService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new CuSendService(
      mocks.prisma as never,
      mocks.cuService as never,
      mocks.pdfService as never,
      mocks.emailQueue as never,
    );
  });

  it('emails pending certifications with the pdf attached and tracks the send date', async () => {
    const result = await service.sendAll('st1', { buildingId: 'b1', year: 2026 });
    expect(result).toEqual({ sent: 1, skipped: 2 });
    const job = (mocks.emailQueue.enqueue as jest.Mock).mock.calls[0][0] as {
      to: string;
      attachments: { filename: string; contentType: string }[];
    };
    expect(job.to).toBe('v@example.com');
    expect(job.attachments[0]).toEqual(
      expect.objectContaining({ filename: 'cu-2026.pdf', contentType: 'application/pdf' }),
    );
    expect(mocks.prisma.client.cuCertification.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'cu1' } }),
    );
  });

  it('skips suppliers outside the requested subset', async () => {
    const result = await service.sendAll('st1', { buildingId: 'b1', year: 2026, supplierIds: ['s2'] });
    expect(result).toEqual({ sent: 0, skipped: 1 });
    expect(mocks.emailQueue.enqueue).not.toHaveBeenCalled();
  });

  it('counts suppressed emails as skipped without tracking', async () => {
    (mocks.emailQueue.enqueue as jest.Mock).mockResolvedValueOnce(null);
    const result = await service.sendAll('st1', { buildingId: 'b1', year: 2026 });
    expect(result).toEqual({ sent: 0, skipped: 3 });
    expect(mocks.prisma.client.cuCertification.update).not.toHaveBeenCalled();
  });
});
