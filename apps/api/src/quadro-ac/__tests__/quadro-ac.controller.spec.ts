jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { QuadroAcController } from '../quadro-ac.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('QuadroAcController', () => {
  let controller: QuadroAcController;
  let service: { getReport: jest.Mock };
  let pdfService: { generateBuffer: jest.Mock };
  let prisma: { client: { studio: { findUnique: jest.Mock } } };

  beforeEach(() => {
    service = { getReport: jest.fn(() => Promise.resolve({ year: 2026, buildings: [] })) };
    pdfService = { generateBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))) };
    prisma = { client: { studio: { findUnique: jest.fn(() => Promise.resolve({ name: 'Studio' })) } } };
    controller = new QuadroAcController(service as never, pdfService as never, prisma as never);
  });

  it('getReport forwards the studio id', async () => {
    await controller.getReport(makeReq(), { year: 2026 });
    expect(service.getReport).toHaveBeenCalledWith('st1', { year: 2026 });
  });

  it('throws when no studio associated', async () => {
    await expect(controller.getReport(makeReq(null), { year: 2026 })).rejects.toThrow('No studio associated');
  });
});
