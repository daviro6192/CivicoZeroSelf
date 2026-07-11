jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateTicketDto: class {},
  UpdateTicketDto: class {},
  TicketResponseDto: class {},
  ListTicketsQueryDto: class {},
  PaginatedResponseDto: class {},
}));

import { TicketsController } from '../tickets.controller';

const MOCK_TICKET = { id: 't1', title: 'Perdita acqua', status: 'aperto' };
const MOCK_UPDATED = { ...MOCK_TICKET, status: 'in_lavorazione' };
const MOCK_LIST = {
  data: [MOCK_TICKET],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    ticketsService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      create: jest.fn(() => Promise.resolve(MOCK_TICKET)),
      get: jest.fn(() => Promise.resolve(MOCK_TICKET)),
      updateTicket: jest.fn(() => Promise.resolve(MOCK_UPDATED)),
    },
  };
}

function mockReq(overrides: Record<string, unknown> = {}) {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId: 'st1', sessionId: 's1', ...overrides },
  } as any;
}

describe('TicketsController', () => {
  let controller: TicketsController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new TicketsController(mocks.ticketsService as any);
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.ticketsService.list).toHaveBeenCalled();
  });

  it('create delegates to service', async () => {
    const dto = { title: 'Perdita', description: 'Dettaglio', category: 'intervento', buildingId: 'b1' };
    const result = await controller.create(mockReq(), dto as any);
    expect(result).toEqual(MOCK_TICKET);
    expect(mocks.ticketsService.create).toHaveBeenCalledWith(dto, expect.objectContaining({ id: 'u1' }));
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 't1');
    expect(result).toEqual(MOCK_TICKET);
    expect(mocks.ticketsService.get).toHaveBeenCalledWith('t1', expect.objectContaining({ id: 'u1' }));
  });

  it('update delegates to service with studioId and userId', async () => {
    const dto = { status: 'in_lavorazione' };
    const result = await controller.update(mockReq(), 't1', dto as any);
    expect(result).toEqual(MOCK_UPDATED);
    expect(mocks.ticketsService.updateTicket).toHaveBeenCalledWith('t1', 'st1', dto, 'u1');
  });
});
