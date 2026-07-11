jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateLegalDocumentDto: class {},
  UpdateLegalDocumentDto: class {},
  ListLegalDocumentsQueryDto: class {},
  LegalDocumentResponseDto: class {},
  SubProcessorResponseDto: class {},
}));

import { LegalController } from '../legal.controller';

function createMocks() {
  return {
    legalService: {
      list: jest.fn(() => Promise.resolve({ data: [], meta: { page: 1, total: 0 } })),
      getLatest: jest.fn(() => Promise.resolve({ id: 'ld1', type: 'privacy_policy' })),
      get: jest.fn(() => Promise.resolve({ id: 'ld1', type: 'privacy_policy' })),
      create: jest.fn(() => Promise.resolve({ id: 'ld2', type: 'terms_of_service' })),
      update: jest.fn(() => Promise.resolve({ id: 'ld1', content: 'Updated' })),
      delete: jest.fn(() => Promise.resolve()),
    },
  };
}

describe('LegalController', () => {
  let controller: LegalController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new LegalController(mocks.legalService as any);
  });

  it('list delegates to service', async () => {
    const result = await controller.list({} as any);
    expect(result).toHaveProperty('data');
  });

  it('getLatest delegates to service', async () => {
    const result = await controller.getLatest('privacy_policy');
    expect(result).toHaveProperty('type', 'privacy_policy');
  });

  it('get delegates to service', async () => {
    const result = await controller.get('ld1');
    expect(result).toHaveProperty('id', 'ld1');
  });

  it('create delegates to service', async () => {
    const result = await controller.create({ type: 'terms_of_service', version: '1.0', content: 'X' } as any);
    expect(result).toHaveProperty('type', 'terms_of_service');
  });

  it('update delegates to service', async () => {
    const result = await controller.update('ld1', { content: 'Updated' } as any);
    expect(result).toHaveProperty('content', 'Updated');
  });

  it('delete returns success message', async () => {
    const result = await controller.delete('ld1');
    expect(result).toEqual({ message: 'Document deleted' });
    expect(mocks.legalService.delete).toHaveBeenCalledWith('ld1');
  });

  it('getSubProcessors returns hardcoded list', () => {
    const result = controller.getSubProcessors();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0]).toHaveProperty('name');
    expect(result[0]).toHaveProperty('purpose');
  });
});
