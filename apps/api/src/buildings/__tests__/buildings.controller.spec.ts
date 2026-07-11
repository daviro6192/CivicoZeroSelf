jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateBuildingDto: class {},
  UpdateBuildingDto: class {},
  ListBuildingsQueryDto: class {},
  BuildingResponseDto: class {},
  BudgetComparisonQueryDto: class {},
  BudgetComparisonResponseDto: class {},
  DelinquencyResponseDto: class {},
  ListDelinquenciesQueryDto: class {},
  PaginatedResponseDto: class {},
}));

import { BuildingsController } from '../buildings.controller';

const MOCK_BUILDING = { id: 'b1', name: 'Condominio Aurora', city: 'Milano' };
const MOCK_LIST = {
  data: [MOCK_BUILDING],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    buildingsService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      create: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
      get: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
      update: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
      delete: jest.fn(() => Promise.resolve()),
      getBudgetComparison: jest.fn(() => Promise.resolve({})),
    },
    delinquenciesService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('BuildingsController', () => {
  let controller: BuildingsController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const prisma = {
      client: {
        condomino: { findUnique: jest.fn(() => Promise.resolve(null)) },
        building: { findUnique: jest.fn(() => Promise.resolve(null)) },
      },
    };
    controller = new BuildingsController(
      mocks.buildingsService as any,
      mocks.delinquenciesService as any,
      { run: jest.fn() } as any,
      prisma as any,
    );
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.buildingsService.list).toHaveBeenCalledWith('st1', expect.anything(), expect.any(String), undefined);
  });

  it('create delegates to service', async () => {
    const dto = {
      name: 'Aurora',
      address: 'Via Roma 1',
      city: 'Milano',
      cap: '20100',
      floors: 5,
      unitsCount: 10,
      elevator: true,
      heating: 'centralizzato',
    };
    const result = await controller.create(mockReq(), dto as any);
    expect(result).toEqual(MOCK_BUILDING);
    expect(mocks.buildingsService.create).toHaveBeenCalledWith('st1', dto);
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 'b1');
    expect(result).toEqual(MOCK_BUILDING);
    expect(mocks.buildingsService.get).toHaveBeenCalledWith('b1', 'st1');
  });

  it('update delegates to service', async () => {
    const result = await controller.update(mockReq(), 'b1', { name: 'New Name' } as any);
    expect(result).toEqual(MOCK_BUILDING);
    expect(mocks.buildingsService.update).toHaveBeenCalledWith('b1', 'st1', { name: 'New Name' });
  });

  it('delete returns success message', async () => {
    const result = await controller.delete(mockReq(), 'b1');
    expect(result).toEqual({ message: 'Building deactivated' });
    expect(mocks.buildingsService.delete).toHaveBeenCalledWith('b1', 'st1');
  });

  it('throws when no studioId', async () => {
    await expect(controller.list(mockReq(null), {} as any)).rejects.toThrow('NO_STUDIO');
  });
});
