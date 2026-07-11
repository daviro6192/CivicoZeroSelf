jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateSupplierDto: class {},
  UpdateSupplierDto: class {},
  ListSuppliersQueryDto: class {},
  SupplierResponseDto: class {},
  SupplierPublicDto: class {},
  MaintenanceResponseDto: class {},
  TransactionResponseDto: class {},
  PaginatedResponseDto: class {},
  PaginatedQueryDto: class {},
}));

import { SuppliersController } from '../suppliers.controller';

const MOCK_SUPPLIER = { id: 's1', company: 'Idraulica Rossi Srl', category: 'idraulica' };
const MOCK_LIST = {
  data: [MOCK_SUPPLIER],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    suppliersService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      listForCondomino: jest.fn(() => Promise.resolve(MOCK_LIST)),
      create: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
      get: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
      getForCondomino: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
      update: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
      delete: jest.fn(() => Promise.resolve()),
      linkBuilding: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
      unlinkBuilding: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
      getMaintenances: jest.fn(() => Promise.resolve({ data: [], meta: { total: 0 } })),
      getTransactions: jest.fn(() => Promise.resolve({ data: [], meta: { total: 0 } })),
      getMyPayments: jest.fn(() => Promise.resolve([])),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('SuppliersController', () => {
  let controller: SuppliersController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const prisma = {
      client: {
        condomino: { findUnique: jest.fn(() => Promise.resolve(null)) },
        building: { findUnique: jest.fn(() => Promise.resolve(null)) },
      },
    };
    const ratingsService = {
      getRatings: jest.fn(),
      upsertOwnRating: jest.fn(),
      deleteOwnRating: jest.fn(),
    };
    controller = new SuppliersController(mocks.suppliersService as any, ratingsService as any, prisma as any);
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.suppliersService.list).toHaveBeenCalledWith('st1', expect.anything());
  });

  it('listForCondomino delegates to service', async () => {
    const result = await controller.listForCondomino(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.suppliersService.listForCondomino).toHaveBeenCalledWith('st1', expect.anything());
  });

  it('create delegates to service', async () => {
    const dto = {
      company: 'Test Srl',
      contact: 'Mario',
      email: 'a@b.it',
      phone: '333',
      piva: '123',
      category: 'idraulica',
    };
    const result = await controller.create(mockReq(), dto as any);
    expect(result).toEqual(MOCK_SUPPLIER);
    expect(mocks.suppliersService.create).toHaveBeenCalledWith('st1', dto);
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 's1');
    expect(result).toEqual(MOCK_SUPPLIER);
    expect(mocks.suppliersService.get).toHaveBeenCalledWith('s1', 'st1');
  });

  it('getForCondomino delegates to service', async () => {
    const result = await controller.getForCondomino(mockReq(), 's1');
    expect(result).toEqual(MOCK_SUPPLIER);
    expect(mocks.suppliersService.getForCondomino).toHaveBeenCalledWith('s1', 'st1');
  });

  it('update delegates to service', async () => {
    const result = await controller.update(mockReq(), 's1', { company: 'New Name' } as any);
    expect(result).toEqual(MOCK_SUPPLIER);
    expect(mocks.suppliersService.update).toHaveBeenCalledWith('s1', 'st1', { company: 'New Name' });
  });

  it('delete returns success message', async () => {
    const result = await controller.delete(mockReq(), 's1');
    expect(result).toEqual({ message: 'Supplier deactivated' });
    expect(mocks.suppliersService.delete).toHaveBeenCalledWith('s1', 'st1');
  });

  it('linkBuilding delegates to service', async () => {
    const result = await controller.linkBuilding(mockReq(), 's1', 'b1');
    expect(result).toEqual(MOCK_SUPPLIER);
    expect(mocks.suppliersService.linkBuilding).toHaveBeenCalledWith('s1', 'b1', 'st1');
  });

  it('unlinkBuilding delegates to service', async () => {
    const result = await controller.unlinkBuilding(mockReq(), 's1', 'b1');
    expect(result).toEqual(MOCK_SUPPLIER);
    expect(mocks.suppliersService.unlinkBuilding).toHaveBeenCalledWith('s1', 'b1', 'st1');
  });

  it('getMaintenances delegates to service', async () => {
    const result = await controller.getMaintenances(mockReq(), 's1', {} as any);
    expect(result.data).toHaveLength(0);
    expect(mocks.suppliersService.getMaintenances).toHaveBeenCalledWith('s1', 'st1', expect.anything());
  });

  it('getMyPayments delegates to service with userId and studioId', async () => {
    await controller.getMyPayments(mockReq());
    expect(mocks.suppliersService.getMyPayments).toHaveBeenCalledWith('u1', 'st1');
  });

  it('getTransactions delegates to service', async () => {
    const result = await controller.getTransactions(mockReq(), 's1', {} as any);
    expect(result.data).toHaveLength(0);
    expect(mocks.suppliersService.getTransactions).toHaveBeenCalledWith('s1', 'st1', expect.anything());
  });

  it('throws when no studioId', async () => {
    await expect(controller.list(mockReq(null), {} as any)).rejects.toThrow('No studio associated');
  });
});
