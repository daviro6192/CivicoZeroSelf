jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { F24Controller } from '../f24.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('F24Controller', () => {
  let controller: F24Controller;
  let service: {
    getPending: jest.Mock;
    generate: jest.Mock;
    list: jest.Mock;
    get: jest.Mock;
    delete: jest.Mock;
    getTracciato: jest.Mock;
  };
  let stateService: { getAlerts: jest.Mock; markDownloaded: jest.Mock; markPaid: jest.Mock };

  beforeEach(() => {
    service = {
      getPending: jest.fn(() => Promise.resolve({ buildingId: 'b1' })),
      generate: jest.fn(() => Promise.resolve({ id: 'f1' })),
      list: jest.fn(() => Promise.resolve({ data: [] })),
      get: jest.fn(() => Promise.resolve({ id: 'f1' })),
      delete: jest.fn(() => Promise.resolve()),
      getTracciato: jest.fn(() => Promise.resolve({ content: 'F24;X', fileName: 'f24-2026-08-16.f24' })),
    };
    stateService = {
      getAlerts: jest.fn(() => Promise.resolve({ overdue: [], dueSoon: [] })),
      markDownloaded: jest.fn(() => Promise.resolve({ id: 'f1', state: 'downloaded' })),
      markPaid: jest.fn(() => Promise.resolve({ id: 'f1', state: 'paid' })),
    };
    controller = new F24Controller(service as never, stateService as never);
  });

  it('getPending forwards studio id and query', async () => {
    await controller.getPending(makeReq(), { buildingId: 'b1' });
    expect(service.getPending).toHaveBeenCalledWith('st1', { buildingId: 'b1' });
  });

  it('generate forwards the dto with the user id', async () => {
    await controller.generate(makeReq(), { buildingId: 'b1', excludeSupplierIds: ['s1'] });
    expect(service.generate).toHaveBeenCalledWith('st1', 'u1', { buildingId: 'b1', excludeSupplierIds: ['s1'] });
  });

  it('downloadTracciato streams the tracciato as attachment', async () => {
    const res = { setHeader: jest.fn(), send: jest.fn() };
    await controller.downloadTracciato(makeReq(), 'f1', res as never);
    expect(service.getTracciato).toHaveBeenCalledWith('f1', 'st1');
    expect(res.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment; filename="f24-2026-08-16.f24"');
    expect(res.send).toHaveBeenCalledWith('F24;X');
  });

  it('list forwards the query', async () => {
    await controller.list(makeReq(), { state: 'to_download' } as never);
    expect(service.list).toHaveBeenCalledWith('st1', { state: 'to_download' });
  });

  it('get and delete forward the f24 id', async () => {
    await controller.get(makeReq(), 'f1');
    expect(service.get).toHaveBeenCalledWith('f1', 'st1');
    const result = await controller.delete(makeReq(), 'f1');
    expect(service.delete).toHaveBeenCalledWith('f1', 'st1');
    expect(result.message).toBe('F24 deleted');
  });

  it('alerts and state transitions forward to the state service', async () => {
    await controller.getAlerts(makeReq());
    expect(stateService.getAlerts).toHaveBeenCalledWith('st1');
    await controller.markDownloaded(makeReq(), 'f1');
    expect(stateService.markDownloaded).toHaveBeenCalledWith('f1', 'st1');
    await controller.markPaid(makeReq(), 'f1', { paidDate: '2026-08-14' });
    expect(stateService.markPaid).toHaveBeenCalledWith('f1', 'st1', { paidDate: '2026-08-14' });
  });

  it('throws when no studio associated', async () => {
    await expect(controller.getPending(makeReq(null), { buildingId: 'b1' })).rejects.toThrow('No studio associated');
  });
});
