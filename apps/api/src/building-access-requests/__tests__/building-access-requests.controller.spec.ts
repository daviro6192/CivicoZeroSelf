import { BuildingAccessRequestsController } from '../building-access-requests.controller';
import { BuildingAccessRequestsService } from '../building-access-requests.service';

interface ServiceMock {
  generateQr: jest.Mock;
  list: jest.Mock;
  get: jest.Mock;
  approve: jest.Mock;
  reject: jest.Mock;
}

function makeService(): ServiceMock {
  return {
    generateQr: jest.fn(),
    list: jest.fn(),
    get: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
  };
}

function makeReq(): { user: { id: string; studioId: string; role: string; email: string; sessionId: string } } {
  return { user: { id: 'u1', studioId: 'studio-1', role: 'admin', email: 'a@b.it', sessionId: 's1' } };
}

describe('BuildingAccessRequestsController', () => {
  it('delegates generateQr to service with studioId', async () => {
    const service = makeService();
    service.generateQr.mockResolvedValue({ url: 'u', qrDataUrl: 'd', expiresAt: 'x', version: 1 });
    const c = new BuildingAccessRequestsController(service as unknown as BuildingAccessRequestsService);
    await c.generateQr(makeReq() as never, 'b1');
    expect(service.generateQr).toHaveBeenCalledWith('b1', 'studio-1');
  });

  it('lists access requests', async () => {
    const service = makeService();
    service.list.mockResolvedValue({ data: [], meta: {} });
    const c = new BuildingAccessRequestsController(service as unknown as BuildingAccessRequestsService);
    await c.list(makeReq() as never, 'b1', { page: 1, limit: 20 });
    expect(service.list).toHaveBeenCalledWith('b1', 'studio-1', { page: 1, limit: 20 });
  });

  it('approves access request with userId', async () => {
    const service = makeService();
    service.approve.mockResolvedValue({});
    const c = new BuildingAccessRequestsController(service as unknown as BuildingAccessRequestsService);
    await c.approve(makeReq() as never, 'r1', { unitId: 'unit-1' });
    expect(service.approve).toHaveBeenCalledWith('r1', 'studio-1', 'u1', { unitId: 'unit-1' });
  });

  it('rejects access request with userId and reason', async () => {
    const service = makeService();
    service.reject.mockResolvedValue({});
    const c = new BuildingAccessRequestsController(service as unknown as BuildingAccessRequestsService);
    await c.reject(makeReq() as never, 'r1', { reason: 'no' });
    expect(service.reject).toHaveBeenCalledWith('r1', 'studio-1', 'u1', { reason: 'no' });
  });
});
