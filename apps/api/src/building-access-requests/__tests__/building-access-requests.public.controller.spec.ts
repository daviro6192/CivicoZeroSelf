import { BuildingAccessRequestsPublicController } from '../building-access-requests.public.controller';
import { BuildingAccessRequestsService } from '../building-access-requests.service';

interface ServiceMock {
  getPublicBuildingInfo: jest.Mock;
  createPublic: jest.Mock;
}

function makeService(): ServiceMock {
  return {
    getPublicBuildingInfo: jest.fn(),
    createPublic: jest.fn(),
  };
}

describe('BuildingAccessRequestsPublicController', () => {
  it('returns building info for valid token', async () => {
    const service = makeService();
    service.getPublicBuildingInfo.mockResolvedValue({ name: 'A', address: 'b', city: 'c', cap: '00100' });
    const c = new BuildingAccessRequestsPublicController(service as unknown as BuildingAccessRequestsService);
    await c.getBuildingInfo('tk');
    expect(service.getPublicBuildingInfo).toHaveBeenCalledWith('tk');
  });

  it('extracts ip from x-forwarded-for header', async () => {
    const service = makeService();
    service.createPublic.mockResolvedValue({ success: true });
    const c = new BuildingAccessRequestsPublicController(service as unknown as BuildingAccessRequestsService);
    const req = { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }, ip: '9.9.9.9' };
    await c.create('tk', { firstName: 'M', lastName: 'R', email: 'm@r.it' }, req as never);
    expect(service.createPublic).toHaveBeenCalledWith('tk', expect.any(Object), '1.2.3.4');
  });

  it('falls back to req.ip when no forwarded header', async () => {
    const service = makeService();
    service.createPublic.mockResolvedValue({ success: true });
    const c = new BuildingAccessRequestsPublicController(service as unknown as BuildingAccessRequestsService);
    const req = { headers: {}, ip: '10.0.0.1' };
    await c.create('tk', { firstName: 'M', lastName: 'R', email: 'm@r.it' }, req as never);
    expect(service.createPublic).toHaveBeenCalledWith('tk', expect.any(Object), '10.0.0.1');
  });
});
