import { JournalController } from '../journal.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('JournalController', () => {
  let controller: JournalController;
  let service: {
    list: jest.Mock;
    get: jest.Mock;
    post: jest.Mock;
    lock: jest.Mock;
    reverse: jest.Mock;
    delete: jest.Mock;
  };

  beforeEach(() => {
    service = {
      list: jest.fn(() => Promise.resolve({ data: [], meta: { total: 0 } })),
      get: jest.fn(() => Promise.resolve({ id: 'e1' })),
      post: jest.fn(() => Promise.resolve({ id: 'e1' })),
      lock: jest.fn(() => Promise.resolve({ id: 'e1' })),
      reverse: jest.fn(() => Promise.resolve({ id: 'e2' })),
      delete: jest.fn(() => Promise.resolve()),
    };
    controller = new JournalController(service as never);
  });

  it('list forwards studio id and query', async () => {
    await controller.list(makeReq(), { buildingId: 'b1' });
    expect(service.list).toHaveBeenCalledWith('st1', { buildingId: 'b1' });
  });

  it('post forwards dto', async () => {
    const dto = { buildingId: 'b1', date: '2026-03-15', description: 'test', lines: [] };
    await controller.post(makeReq(), dto);
    expect(service.post).toHaveBeenCalledWith('st1', dto);
  });

  it('get forwards id and studio', async () => {
    await controller.get(makeReq(), 'e1');
    expect(service.get).toHaveBeenCalledWith('e1', 'st1');
  });

  it('lock forwards id and studio', async () => {
    await controller.lock(makeReq(), 'e1');
    expect(service.lock).toHaveBeenCalledWith('e1', 'st1');
  });

  it('reverse forwards id, studio and dto', async () => {
    await controller.reverse(makeReq(), 'e1', { description: 'storno' });
    expect(service.reverse).toHaveBeenCalledWith('e1', 'st1', { description: 'storno' });
  });

  it('delete forwards id and studio', async () => {
    const result = await controller.delete(makeReq(), 'e1');
    expect(service.delete).toHaveBeenCalledWith('e1', 'st1');
    expect(result.message).toBe('Journal entry deleted');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.get(makeReq(null), 'e1')).rejects.toThrow('No studio associated');
  });
});
