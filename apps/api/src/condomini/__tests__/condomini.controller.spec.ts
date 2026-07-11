jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateCondominoDto: class {},
  UpdateCondominoDto: class {},
  ListCondominiQueryDto: class {},
  InviteCondominoDto: class {},
  CondominoResponseDto: class {},
  CondominoSummaryDto: class {},
  PaginatedResponseDto: class {},
  ListRatesQueryDto: class {},
  RateResponseDto: class {},
}));

import { CondominiController } from '../condomini.controller';

const MOCK_CONDOMINO = { id: 'c1', firstName: 'Mario', lastName: 'Bianchi', email: 'mario@test.it' };
const MOCK_LIST = {
  data: [MOCK_CONDOMINO],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    condominiService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      create: jest.fn(() => Promise.resolve(MOCK_CONDOMINO)),
      get: jest.fn(() => Promise.resolve(MOCK_CONDOMINO)),
      update: jest.fn(() => Promise.resolve(MOCK_CONDOMINO)),
      delete: jest.fn(() => Promise.resolve()),
      invite: jest.fn(() => Promise.resolve({ message: 'Invite sent' })),
      getRates: jest.fn(() => Promise.resolve({ data: [], meta: { total: 0 } })),
      getDataForExport: jest.fn(() =>
        Promise.resolve({
          building: { name: 'Aurora', address: 'Via Roma 1', city: 'Milano', cap: '20100' },
          condomini: [],
        }),
      ),
    },
    pdfService: {
      generate: jest.fn(() => ({ pipe: jest.fn(), end: jest.fn() })),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('CondominiController', () => {
  let controller: CondominiController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new CondominiController(mocks.condominiService as any, mocks.pdfService as any);
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.condominiService.list).toHaveBeenCalledWith('st1', expect.anything());
  });

  it('create delegates to service', async () => {
    const dto = { firstName: 'Mario', lastName: 'Bianchi', email: 'mario@test.it', buildingId: 'b1', unitId: 'u1' };
    const result = await controller.create(mockReq(), dto as any);
    expect(result).toEqual(MOCK_CONDOMINO);
  });

  it('get delegates to service with user context', async () => {
    const result = await controller.get(mockReq(), 'c1');
    expect(result).toEqual(MOCK_CONDOMINO);
    expect(mocks.condominiService.get).toHaveBeenCalledWith('c1', expect.objectContaining({ studioId: 'st1' }));
  });

  it('update delegates to service', async () => {
    const result = await controller.update(mockReq(), 'c1', { firstName: 'Luigi' } as any);
    expect(result).toEqual(MOCK_CONDOMINO);
  });

  it('delete returns success message', async () => {
    const result = await controller.delete(mockReq(), 'c1');
    expect(result).toEqual({ message: 'Condomino deactivated' });
    expect(mocks.condominiService.delete).toHaveBeenCalledWith('c1', 'st1');
  });

  it('invite delegates to service', async () => {
    const result = await controller.invite(mockReq(), 'c1', { sendEmail: true } as any);
    expect(result).toEqual({ message: 'Invite sent' });
  });

  it('getRates delegates to service', async () => {
    const result = await controller.getRates(mockReq(), 'c1', {} as any);
    expect(result.data).toHaveLength(0);
  });

  it('exportRegistro sets pdf headers and returns streamable file', async () => {
    const res = { setHeader: jest.fn() } as any;
    const mockDoc = { pipe: jest.fn(), end: jest.fn() };
    mocks.pdfService.generate.mockReturnValue(mockDoc);

    const result = await controller.exportRegistro(mockReq(), 'b1', res);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'application/pdf');
    expect(res.setHeader).toHaveBeenCalledWith('Content-Disposition', expect.stringContaining('.pdf'));
    expect(result).toBeDefined();
  });
});
