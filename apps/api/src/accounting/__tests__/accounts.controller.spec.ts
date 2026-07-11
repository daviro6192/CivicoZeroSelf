import { AccountsController } from '../accounts.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('AccountsController', () => {
  let controller: AccountsController;
  let service: {
    list: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    updateNota: jest.Mock;
    delete: jest.Mock;
    seed: jest.Mock;
  };

  beforeEach(() => {
    service = {
      list: jest.fn(() => Promise.resolve([])),
      create: jest.fn(() => Promise.resolve({ id: 'a1' })),
      update: jest.fn(() => Promise.resolve({ id: 'a1' })),
      updateNota: jest.fn(() => Promise.resolve({ id: 'a1' })),
      delete: jest.fn(() => Promise.resolve()),
      seed: jest.fn(() => Promise.resolve([])),
    };
    controller = new AccountsController(service as never);
  });

  it('list forwards studio id and query', async () => {
    await controller.list(makeReq(), { buildingId: 'b1' });
    expect(service.list).toHaveBeenCalledWith('st1', { buildingId: 'b1' });
  });

  it('create forwards dto', async () => {
    const dto = { buildingId: 'b1', code: '5.13', name: 'Disinfestazione', type: 'expense' as never };
    await controller.create(makeReq(), dto);
    expect(service.create).toHaveBeenCalledWith('st1', dto);
  });

  it('seed forwards building id', async () => {
    await controller.seed(makeReq(), { buildingId: 'b1' });
    expect(service.seed).toHaveBeenCalledWith('st1', 'b1');
  });

  it('update forwards id, studio and dto', async () => {
    await controller.update(makeReq(), 'a1', { name: 'Luce' });
    expect(service.update).toHaveBeenCalledWith('a1', 'st1', { name: 'Luce' });
  });

  it('updateNota forwards id, studio and dto', async () => {
    await controller.updateNota(makeReq(), 'a1', { text: 'nota' });
    expect(service.updateNota).toHaveBeenCalledWith('a1', 'st1', { text: 'nota' });
  });

  it('delete forwards id and studio', async () => {
    const result = await controller.delete(makeReq(), 'a1');
    expect(service.delete).toHaveBeenCalledWith('a1', 'st1');
    expect(result.message).toBe('Account deactivated');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.list(makeReq(null), { buildingId: 'b1' })).rejects.toThrow('No studio associated');
  });
});
