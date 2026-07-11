import { BuildingWorksController } from '../building-works.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('BuildingWorksController', () => {
  let controller: BuildingWorksController;
  let service: Record<string, jest.Mock>;

  beforeEach(() => {
    service = {
      list: jest.fn(() => Promise.resolve([])),
      create: jest.fn(() => Promise.resolve({ id: 'w1' })),
      update: jest.fn(() => Promise.resolve({ id: 'w1' })),
      delete: jest.fn(() => Promise.resolve()),
      addPayment: jest.fn(() => Promise.resolve()),
      deletePayment: jest.fn(() => Promise.resolve()),
      getDeductions: jest.fn(() => Promise.resolve({ workId: 'w1' })),
      getExport: jest.fn(() => Promise.resolve({ content: 'DETRAZIONI', fileName: 'detrazioni-2026.txt' })),
    };
    controller = new BuildingWorksController(service as never);
  });

  it('crud endpoints forward the studio id', async () => {
    await controller.list(makeReq(), { buildingId: 'b1' });
    expect(service.list).toHaveBeenCalledWith('st1', { buildingId: 'b1' });
    await controller.update(makeReq(), 'w1', { amountPaid: 100 });
    expect(service.update).toHaveBeenCalledWith('w1', 'st1', { amountPaid: 100 });
    await controller.addPayment(makeReq(), 'w1', { unitId: 'u1', amount: 100, paidDate: '2026-11-30' });
    expect(service.addPayment).toHaveBeenCalledWith('w1', 'st1', {
      unitId: 'u1',
      amount: 100,
      paidDate: '2026-11-30',
    });
  });

  it('export streams the txt as attachment', async () => {
    const res = { setHeader: jest.fn(), send: jest.fn() };
    await controller.export(makeReq(), 'w1', res as never);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment; filename="detrazioni-2026.txt"');
    expect(res.send).toHaveBeenCalledWith('DETRAZIONI');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.list(makeReq(null), { buildingId: 'b1' })).rejects.toThrow('No studio associated');
  });
});
