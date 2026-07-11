import { CreditNotesController } from '../credit-notes.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('CreditNotesController', () => {
  let controller: CreditNotesController;
  let service: { list: jest.Mock; get: jest.Mock; create: jest.Mock; void: jest.Mock };

  beforeEach(() => {
    service = {
      list: jest.fn(() => Promise.resolve({ data: [], meta: { total: 0 } })),
      get: jest.fn(() => Promise.resolve({ id: 'cn1' })),
      create: jest.fn(() => Promise.resolve({ id: 'cn1' })),
      void: jest.fn(() => Promise.resolve({ id: 'cn1' })),
    };
    controller = new CreditNotesController(service as never);
  });

  it('list forwards studio id and query', async () => {
    await controller.list(makeReq(), { buildingId: 'b1' });
    expect(service.list).toHaveBeenCalledWith('st1', { buildingId: 'b1' });
  });

  it('get forwards id and studio', async () => {
    await controller.get(makeReq(), 'cn1');
    expect(service.get).toHaveBeenCalledWith('cn1', 'st1');
  });

  it('create forwards dto', async () => {
    const dto = {
      amount: 100,
      description: 'rimborso',
      unitId: 'u1',
      buildingId: 'b1',
      type: 'refund' as never,
    };
    await controller.create(makeReq(), dto);
    expect(service.create).toHaveBeenCalledWith('st1', dto);
  });

  it('void forwards id and studio', async () => {
    await controller.void(makeReq(), 'cn1');
    expect(service.void).toHaveBeenCalledWith('cn1', 'st1');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.list(makeReq(null), {})).rejects.toThrow('No studio associated');
  });
});
