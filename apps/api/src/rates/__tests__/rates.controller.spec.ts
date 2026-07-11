jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  ListRatesQueryDto: class {},
  GenerateRatesDto: class {},
  PayRateDto: class {},
  RateResponseDto: class {},
  PaginatedResponseDto: class {},
}));

import { RatesController } from '../rates.controller';

const MOCK_RATE = { id: 'r1', amount: 500, status: 'pending' };
const MOCK_LIST = {
  data: [MOCK_RATE],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    service: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      get: jest.fn(() => Promise.resolve(MOCK_RATE)),
      generate: jest.fn(() => Promise.resolve([MOCK_RATE])),
      pay: jest.fn(() => Promise.resolve(MOCK_RATE)),
      calculateLateInterest: jest.fn(() => Promise.resolve(3)),
    },
    prisma: {
      client: {
        condomino: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'c1' })),
        },
      },
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('RatesController', () => {
  let controller: RatesController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new RatesController(mocks.service as any, mocks.prisma as any);
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.service.list).toHaveBeenCalledWith('st1', expect.anything());
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 'r1');
    expect(result).toEqual(MOCK_RATE);
    expect(mocks.service.get).toHaveBeenCalledWith('r1', 'st1');
  });

  it('generate delegates to service', async () => {
    const dto = { quarter: 1, year: 2026 };
    const result = await controller.generate(mockReq(), 'b1', dto as any);
    expect(result).toEqual([MOCK_RATE]);
    expect(mocks.service.generate).toHaveBeenCalledWith('st1', 'b1', dto);
  });

  it('pay delegates to service', async () => {
    const dto = { amount: 250 };
    const result = await controller.pay(mockReq(), 'r1', dto as any);
    expect(result).toEqual(MOCK_RATE);
    expect(mocks.service.pay).toHaveBeenCalledWith('r1', 'st1', dto);
  });

  it('calculateInterest returns updated count', async () => {
    const result = await controller.calculateInterest(mockReq(), 'b1');
    expect(result).toEqual({ updated: 3 });
    expect(mocks.service.calculateLateInterest).toHaveBeenCalledWith('b1', 'st1');
  });

  it('throws when no studioId', async () => {
    await expect(controller.list(mockReq(null), {} as any)).rejects.toThrow('NO_STUDIO');
  });
});
