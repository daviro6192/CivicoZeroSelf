jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { CuController } from '../cu.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('CuController', () => {
  let controller: CuController;
  let cuService: { generate: jest.Mock; list: jest.Mock; getExport: jest.Mock; getPdfData: jest.Mock };
  let pdfService: { generateBuffer: jest.Mock };
  let sendService: { sendAll: jest.Mock };

  beforeEach(() => {
    cuService = {
      generate: jest.fn(() => Promise.resolve([])),
      list: jest.fn(() => Promise.resolve([])),
      getExport: jest.fn(() => Promise.resolve({ content: 'CU;2026', fileName: 'cu-2026.cu' })),
      getPdfData: jest.fn(() => Promise.resolve({ data: { year: 2026 }, studioName: 'S' })),
    };
    pdfService = { generateBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))) };
    sendService = { sendAll: jest.fn(() => Promise.resolve({ sent: 1, skipped: 0 })) };
    controller = new CuController(cuService as never, pdfService as never, sendService as never);
  });

  it('generate and list forward studio id', async () => {
    await controller.generate(makeReq(), { buildingId: 'b1', year: 2026 });
    expect(cuService.generate).toHaveBeenCalledWith('st1', { buildingId: 'b1', year: 2026 });
    await controller.list(makeReq(), { buildingId: 'b1', year: 2026 });
    expect(cuService.list).toHaveBeenCalledWith('st1', { buildingId: 'b1', year: 2026 });
  });

  it('export streams the tracciato as attachment', async () => {
    const res = { setHeader: jest.fn(), send: jest.fn() };
    await controller.export(makeReq(), { buildingId: 'b1', year: 2026 }, res as never);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment; filename="cu-2026.cu"');
    expect(res.send).toHaveBeenCalledWith('CU;2026');
  });

  it('send forwards the dto', async () => {
    const result = await controller.send(makeReq(), { buildingId: 'b1', year: 2026 });
    expect(sendService.sendAll).toHaveBeenCalledWith('st1', { buildingId: 'b1', year: 2026 });
    expect(result.sent).toBe(1);
  });

  it('throws when no studio associated', async () => {
    await expect(controller.list(makeReq(null), { buildingId: 'b1', year: 2026 })).rejects.toThrow(
      'No studio associated',
    );
  });
});
