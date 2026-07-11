jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  DelinquencyResponseDto: class {},
  DelinquencySummaryDto: class {},
  ListDelinquenciesQueryDto: class {},
  PaginatedResponseDto: class {},
}));

import { DelinquenciesController } from '../delinquencies.controller';

const MOCK_DELINQUENCY = { id: 'd1', amount: 1200, status: 'active' };
const MOCK_LIST = {
  data: [MOCK_DELINQUENCY],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};
const MOCK_SUMMARY = [{ buildingId: 'b1', total: 5000, count: 3 }];

function createMocks() {
  return {
    delinquenciesService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      getSummary: jest.fn(() => Promise.resolve(MOCK_SUMMARY)),
      get: jest.fn(() => Promise.resolve(MOCK_DELINQUENCY)),
      notify: jest.fn(() => Promise.resolve({ jobId: 'job1' })),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('DelinquenciesController', () => {
  let controller: DelinquenciesController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new DelinquenciesController(mocks.delinquenciesService as any);
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.delinquenciesService.list).toHaveBeenCalledWith('st1', expect.anything());
  });

  it('getSummary delegates to service', async () => {
    const result = await controller.getSummary(mockReq());
    expect(result).toEqual(MOCK_SUMMARY);
    expect(mocks.delinquenciesService.getSummary).toHaveBeenCalledWith('st1');
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 'd1');
    expect(result).toEqual(MOCK_DELINQUENCY);
    expect(mocks.delinquenciesService.get).toHaveBeenCalledWith('d1', 'st1');
  });

  it('notify delegates to service and returns jobId', async () => {
    const result = await controller.notify(mockReq(), 'd1');
    expect(result).toEqual({ jobId: 'job1' });
    expect(mocks.delinquenciesService.notify).toHaveBeenCalledWith('d1', 'st1');
  });

  it('throws when no studioId', async () => {
    await expect(controller.list(mockReq(null), {} as any)).rejects.toThrow('No studio associated');
  });
});
