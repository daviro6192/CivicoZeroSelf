import { BankMovementsController } from '../bank-movements.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('BankMovementsController', () => {
  let controller: BankMovementsController;
  let service: {
    importStatements: jest.Mock;
    list: jest.Mock;
    assign: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };

  beforeEach(() => {
    service = {
      importStatements: jest.fn(() => Promise.resolve({ results: [], summary: {} })),
      list: jest.fn(() => Promise.resolve({ data: [], meta: { total: 0 } })),
      assign: jest.fn(() => Promise.resolve({ id: 'm1' })),
      update: jest.fn(() => Promise.resolve({ id: 'm1' })),
      delete: jest.fn(() => Promise.resolve()),
    };
    controller = new BankMovementsController(service as never);
  });

  it('import forwards studio id and files', async () => {
    const files = [{ buffer: Buffer.from('x'), originalname: 'a.csv', size: 1 }];
    await controller.importStatements(makeReq(), files);
    expect(service.importStatements).toHaveBeenCalledWith('st1', files);
  });

  it('import defaults to an empty file list', async () => {
    await controller.importStatements(makeReq(), undefined);
    expect(service.importStatements).toHaveBeenCalledWith('st1', []);
  });

  it('list forwards query', async () => {
    await controller.list(makeReq(), { unassigned: true } as never);
    expect(service.list).toHaveBeenCalledWith('st1', { unassigned: true });
  });

  it('assign forwards movement, studio and building', async () => {
    await controller.assign(makeReq(), 'm1', { buildingId: 'b1' });
    expect(service.assign).toHaveBeenCalledWith('m1', 'st1', 'b1');
  });

  it('update forwards movement, studio and payload', async () => {
    await controller.update(makeReq(), 'm1', { amount: 42, description: 'x' });
    expect(service.update).toHaveBeenCalledWith('m1', 'st1', { amount: 42, description: 'x' });
  });

  it('delete forwards id and studio', async () => {
    const result = await controller.delete(makeReq(), 'm1');
    expect(service.delete).toHaveBeenCalledWith('m1', 'st1');
    expect(result.message).toBe('Bank movement deleted');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.list(makeReq(null), {} as never)).rejects.toThrow('No studio associated');
  });
});
