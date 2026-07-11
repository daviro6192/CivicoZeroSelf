import { BudgetsController } from '../budgets.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('BudgetsController', () => {
  let controller: BudgetsController;
  let service: { get: jest.Mock; createFromConsuntivo: jest.Mock; update: jest.Mock; delete: jest.Mock };

  beforeEach(() => {
    service = {
      get: jest.fn(() => Promise.resolve({ id: 'bud1' })),
      createFromConsuntivo: jest.fn(() => Promise.resolve({ id: 'bud1' })),
      update: jest.fn(() => Promise.resolve({ id: 'bud1' })),
      delete: jest.fn(() => Promise.resolve()),
    };
    controller = new BudgetsController(service as never);
  });

  it('get forwards studio id and query', async () => {
    await controller.get(makeReq(), { buildingId: 'b1', fiscalYear: 2027 });
    expect(service.get).toHaveBeenCalledWith('st1', { buildingId: 'b1', fiscalYear: 2027 });
  });

  it('copyFromConsuntivo forwards the dto', async () => {
    const dto = { buildingId: 'b1', fiscalYear: 2027, sourceFiscalYear: 2026, variationPct: 5 };
    await controller.copyFromConsuntivo(makeReq(), dto);
    expect(service.createFromConsuntivo).toHaveBeenCalledWith('st1', dto);
  });

  it('update forwards budget id and dto', async () => {
    await controller.update(makeReq(), 'bud1', { lines: [] });
    expect(service.update).toHaveBeenCalledWith('bud1', 'st1', { lines: [] });
  });

  it('delete forwards budget id', async () => {
    const result = await controller.delete(makeReq(), 'bud1');
    expect(service.delete).toHaveBeenCalledWith('bud1', 'st1');
    expect(result.message).toBe('Budget deleted');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.get(makeReq(null), { buildingId: 'b1', fiscalYear: 2027 })).rejects.toThrow(
      'No studio associated',
    );
  });
});
