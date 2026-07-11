import { Modello770Controller } from '../modello770.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('Modello770Controller', () => {
  let controller: Modello770Controller;
  let service: { getProspetto: jest.Mock; getExport: jest.Mock };

  beforeEach(() => {
    service = {
      getProspetto: jest.fn(() => Promise.resolve({ buildingId: 'b1' })),
      getExport: jest.fn(() => Promise.resolve({ content: '770;2026', fileName: 'modello770-2026.txt' })),
    };
    controller = new Modello770Controller(service as never);
  });

  it('getProspetto forwards studio id and query', async () => {
    await controller.getProspetto(makeReq(), { buildingId: 'b1', year: 2026 });
    expect(service.getProspetto).toHaveBeenCalledWith('st1', { buildingId: 'b1', year: 2026 });
  });

  it('export streams the txt as attachment', async () => {
    const res = { setHeader: jest.fn(), send: jest.fn() };
    await controller.export(makeReq(), { buildingId: 'b1', year: 2026 }, res as never);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment; filename="modello770-2026.txt"');
    expect(res.send).toHaveBeenCalledWith('770;2026');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.getProspetto(makeReq(null), { buildingId: 'b1', year: 2026 })).rejects.toThrow(
      'No studio associated',
    );
  });
});
