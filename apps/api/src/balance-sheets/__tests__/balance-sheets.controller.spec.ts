jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateBalanceSheetDto: class {},
  UpdateBalanceSheetDto: class {},
  BalanceSheetResponseDto: class {},
  ExpenseDistributionDto: class {},
  ListBalanceSheetsQueryDto: class {},
  PaginatedResponseDto: class {},
}));

import { BalanceSheetsController } from '../balance-sheets.controller';

const MOCK_SHEET = { id: 'bs1', year: 2026, type: 'consuntivo' };
const MOCK_LIST = {
  data: [MOCK_SHEET],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    service: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      listForCondomino: jest.fn(() => Promise.resolve(MOCK_LIST)),
      get: jest.fn(() => Promise.resolve(MOCK_SHEET)),
      getForCondomino: jest.fn(() => Promise.resolve(MOCK_SHEET)),
      create: jest.fn(() => Promise.resolve(MOCK_SHEET)),
      update: jest.fn(() => Promise.resolve(MOCK_SHEET)),
      delete: jest.fn(() => Promise.resolve()),
      getDistribution: jest.fn(() => Promise.resolve([])),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('BalanceSheetsController', () => {
  let controller: BalanceSheetsController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new BalanceSheetsController(mocks.service as any);
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.service.list).toHaveBeenCalledWith('st1', expect.anything());
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 'bs1');
    expect(result).toEqual(MOCK_SHEET);
    expect(mocks.service.get).toHaveBeenCalledWith('bs1', 'st1');
  });

  it('create delegates to service with userId', async () => {
    const dto = { buildingId: 'b1', year: 2026, type: 'consuntivo' };
    const result = await controller.create(mockReq(), dto as any);
    expect(result).toEqual(MOCK_SHEET);
    expect(mocks.service.create).toHaveBeenCalledWith('st1', 'u1', dto);
  });

  it('delete delegates to service', async () => {
    await controller.delete(mockReq(), 'bs1');
    expect(mocks.service.delete).toHaveBeenCalledWith('bs1', 'st1');
  });

  it('distribution parses year as integer', async () => {
    await controller.distribution(mockReq(), 'b1', '2026');
    expect(mocks.service.getDistribution).toHaveBeenCalledWith('b1', 'st1', 2026);
  });

  it('listForCondomino delegates to service', async () => {
    const result = await controller.listForCondomino(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.service.listForCondomino).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'u1' }),
      expect.anything(),
    );
  });

  it('getForCondomino delegates to service', async () => {
    const result = await controller.getForCondomino(mockReq(), 'bs1');
    expect(result).toEqual(MOCK_SHEET);
    expect(mocks.service.getForCondomino).toHaveBeenCalledWith('bs1', expect.objectContaining({ id: 'u1' }));
  });

  it('throws when no studioId', async () => {
    await expect(controller.list(mockReq(null), {} as any)).rejects.toThrow('No studio associated');
  });
});
