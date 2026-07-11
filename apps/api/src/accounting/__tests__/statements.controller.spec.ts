import { StatementsController } from '../statements.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('StatementsController', () => {
  let controller: StatementsController;
  let service: { getStatement: jest.Mock; getConsuntivo: jest.Mock };

  beforeEach(() => {
    service = {
      getStatement: jest.fn(() => Promise.resolve({ buildingId: 'b1' })),
      getConsuntivo: jest.fn(() => Promise.resolve({ buildingId: 'b1' })),
    };
    controller = new StatementsController(service as never);
  });

  it('getStatement forwards studio id and query', async () => {
    await controller.getStatement(makeReq(), { buildingId: 'b1', fiscalYear: 2026 });
    expect(service.getStatement).toHaveBeenCalledWith('st1', { buildingId: 'b1', fiscalYear: 2026 });
  });

  it('getConsuntivo forwards studio id and query', async () => {
    await controller.getConsuntivo(makeReq(), { buildingId: 'b1', fiscalYear: 2026 });
    expect(service.getConsuntivo).toHaveBeenCalledWith('st1', { buildingId: 'b1', fiscalYear: 2026 });
  });

  it('throws when no studio associated', async () => {
    await expect(controller.getStatement(makeReq(null), { buildingId: 'b1', fiscalYear: 2026 })).rejects.toThrow(
      'No studio associated',
    );
  });
});
