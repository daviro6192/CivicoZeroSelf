jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateCommunicationDto: class {},
  UpdateCommunicationDto: class {},
  CommunicationResponseDto: class {},
  ListCommunicationsQueryDto: class {},
  PaginatedResponseDto: class {},
}));

import { CommunicationsController } from '../communications.controller';

const MOCK_COMM = { id: 'c1', subject: 'Avviso', status: 'draft' };
const MOCK_LIST = {
  data: [MOCK_COMM],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    communicationsService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      listForCondomino: jest.fn(() => Promise.resolve(MOCK_LIST)),
      create: jest.fn(() => Promise.resolve(MOCK_COMM)),
      get: jest.fn(() => Promise.resolve(MOCK_COMM)),
      update: jest.fn(() => Promise.resolve({ ...MOCK_COMM, subject: 'Aggiornato' })),
      remove: jest.fn(() => Promise.resolve()),
      approve: jest.fn(() => Promise.resolve({ ...MOCK_COMM, status: 'approved' })),
      sendApproved: jest.fn(() => Promise.resolve({ ...MOCK_COMM, status: 'sent' })),
      cancel: jest.fn(() => Promise.resolve({ ...MOCK_COMM, status: 'cancelled' })),
    },
  };
}

function mockReq() {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId: 'st1', sessionId: 's1' },
  } as any;
}

describe('CommunicationsController', () => {
  let controller: CommunicationsController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new CommunicationsController(mocks.communicationsService as any, {} as any);
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.communicationsService.list).toHaveBeenCalledWith('st1', {});
  });

  it('listReceived delegates to listForCondomino', async () => {
    const result = await controller.listReceived(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.communicationsService.listForCondomino).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'u1' }),
      {},
    );
  });

  it('create delegates to service', async () => {
    const dto = { subject: 'Avviso', body: '<p>Testo</p>', buildingId: 'b1' };
    const result = await controller.create(mockReq(), dto as any);
    expect(result).toEqual(MOCK_COMM);
    expect(mocks.communicationsService.create).toHaveBeenCalledWith('st1', dto);
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 'c1');
    expect(result).toEqual(MOCK_COMM);
    expect(mocks.communicationsService.get).toHaveBeenCalledWith('c1', 'st1');
  });

  it('update delegates to service', async () => {
    const dto = { subject: 'Aggiornato' };
    const result = await controller.update(mockReq(), 'c1', dto as any);
    expect(result).toEqual({ ...MOCK_COMM, subject: 'Aggiornato' });
    expect(mocks.communicationsService.update).toHaveBeenCalledWith('c1', 'st1', dto);
  });

  it('delete delegates to service', async () => {
    await controller.remove(mockReq(), 'c1');
    expect(mocks.communicationsService.remove).toHaveBeenCalledWith('c1', 'st1');
  });

  it('approve delegates to service', async () => {
    const result = await controller.approve(mockReq(), 'c1');
    expect(result).toEqual({ ...MOCK_COMM, status: 'approved' });
    expect(mocks.communicationsService.approve).toHaveBeenCalledWith('c1', 'st1');
  });

  it('approveSend delegates to service', async () => {
    const result = await controller.approveSend(mockReq(), 'c1');
    expect(result).toEqual({ ...MOCK_COMM, status: 'sent' });
    expect(mocks.communicationsService.sendApproved).toHaveBeenCalledWith('c1', 'st1');
  });

  it('cancel delegates to service', async () => {
    const result = await controller.cancel(mockReq(), 'c1');
    expect(result).toEqual({ ...MOCK_COMM, status: 'cancelled' });
    expect(mocks.communicationsService.cancel).toHaveBeenCalledWith('c1', 'st1');
  });
});
