jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  AgendaItemResponseDto: class {},
  ListAgendaQueryDto: class {},
  PaginatedResponseDto: class {},
}));

import { AgendaController } from '../agenda.controller';

const MOCK_LIST = {
  data: [{ id: 'item1', title: 'Test item', type: 'rate' }],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    agendaService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('AgendaController', () => {
  let controller: AgendaController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new AgendaController(mocks.agendaService as any);
  });

  it('list delegates to agendaService with user context', async () => {
    const query = { page: 1, limit: 20 };
    const result = await controller.list(mockReq(), query as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.agendaService.list).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'u1', studioId: 'st1' }),
      query,
    );
  });

  it('passes full user object to service', async () => {
    await controller.list(mockReq(), {} as any);
    expect(mocks.agendaService.list).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'u1', role: 'admin', studioId: 'st1' }),
      expect.anything(),
    );
  });
});
