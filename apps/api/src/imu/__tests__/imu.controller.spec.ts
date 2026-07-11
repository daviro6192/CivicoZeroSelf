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

import { ImuController } from '../imu.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('ImuController', () => {
  let controller: ImuController;
  let service: Record<string, jest.Mock>;

  beforeEach(() => {
    service = {
      list: jest.fn(() => Promise.resolve([])),
      create: jest.fn(() => Promise.resolve({ id: 'p1' })),
      update: jest.fn(() => Promise.resolve({ id: 'p1' })),
      delete: jest.fn(() => Promise.resolve()),
      getSummary: jest.fn(() => Promise.resolve({ buildingId: 'b1' })),
      generateF24: jest.fn(() => Promise.resolve({ id: 'f1' })),
    };
    controller = new ImuController(service as never);
  });

  it('crud endpoints forward the studio id', async () => {
    await controller.list(makeReq(), { buildingId: 'b1' });
    expect(service.list).toHaveBeenCalledWith('st1', { buildingId: 'b1' });
    await controller.update(makeReq(), 'p1', { aliquota: 8.6 });
    expect(service.update).toHaveBeenCalledWith('p1', 'st1', { aliquota: 8.6 });
    await controller.delete(makeReq(), 'p1');
    expect(service.delete).toHaveBeenCalledWith('p1', 'st1');
  });

  it('summary and f24 generation forward studio and user', async () => {
    await controller.summary(makeReq(), { buildingId: 'b1', year: 2026 });
    expect(service.getSummary).toHaveBeenCalledWith('st1', { buildingId: 'b1', year: 2026 });
    await controller.generateF24(makeReq(), { buildingId: 'b1', year: 2026, rata: 'acconto' });
    expect(service.generateF24).toHaveBeenCalledWith('st1', 'u1', { buildingId: 'b1', year: 2026, rata: 'acconto' });
  });

  it('throws when no studio associated', async () => {
    await expect(controller.list(makeReq(null), { buildingId: 'b1' })).rejects.toThrow('No studio associated');
  });
});
