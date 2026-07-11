jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  ConsentRecordDto: class {},
  CookieConsentDto: class {},
  DataExportRequestDto: class {},
  DeletionRequestDto: class {},
  PaginatedQueryDto: class {},
  CONSENT_TYPES: ['privacy_policy', 'terms_of_service', 'marketing_email', 'analytics', 'data_processing'],
}));

import { GdprController, GdprAdminController } from '../gdpr.controller';

function mockReq(overrides: Partial<{ user: unknown; ip: string; headers: Record<string, string> }> = {}): any {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'condomino', studioId: null, sessionId: 's1' },
    ip: '127.0.0.1',
    headers: { 'user-agent': 'jest-test' },
    ...overrides,
  };
}

function createMocks() {
  return {
    gdprService: {
      recordConsent: jest.fn(() => Promise.resolve({ id: 'cr1', consentType: 'privacy_policy' })),
      getConsents: jest.fn(() => Promise.resolve([{ id: 'cr1' }])),
      revokeConsent: jest.fn(() => Promise.resolve({ id: 'cr2', granted: false })),
      setCookieConsent: jest.fn(() => Promise.resolve({ accepted: true })),
      requestExport: jest.fn(() => Promise.resolve({ id: 'ex1', userId: 'u1' })),
      requestDeletion: jest.fn(() => Promise.resolve({ id: 'del1', userId: 'u1' })),
      cancelDeletion: jest.fn(() => Promise.resolve({ cancelled: true })),
      getMyRequests: jest.fn(() => Promise.resolve({ exports: [], deletions: [] })),
      getAccessLogs: jest.fn(() => Promise.resolve({ data: [], meta: { page: 1, total: 0 } })),
    },
  };
}

describe('GdprController', () => {
  let controller: GdprController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new GdprController(mocks.gdprService as any);
  });

  it('recordConsent delegates to service', async () => {
    const dto = { consentType: 'privacy_policy', granted: true, policyVersion: '1.0' };
    const result = await controller.recordConsent(mockReq(), dto as any);
    expect(result).toHaveProperty('consentType', 'privacy_policy');
    expect(mocks.gdprService.recordConsent).toHaveBeenCalledWith('u1', dto, '127.0.0.1', 'jest-test');
  });

  it('getConsents delegates to service', async () => {
    const result = await controller.getConsents(mockReq());
    expect(result).toHaveLength(1);
    expect(mocks.gdprService.getConsents).toHaveBeenCalledWith('u1');
  });

  it('revokeConsent delegates to service', async () => {
    const result = await controller.revokeConsent(mockReq(), 'privacy_policy');
    expect(result).toHaveProperty('granted', false);
  });

  it('revokeConsent throws on invalid type', async () => {
    await expect(controller.revokeConsent(mockReq(), 'invalid_type')).rejects.toThrow();
  });

  it('setCookieConsent delegates to service', async () => {
    const dto = { necessary: true, analytics: false, functional: false, marketing: false };
    const result = await controller.setCookieConsent(mockReq(), dto as any);
    expect(result).toEqual({ accepted: true });
  });

  it('requestExport delegates to service', async () => {
    const result = await controller.requestExport(mockReq());
    expect(result).toHaveProperty('id', 'ex1');
  });

  it('requestDeletion delegates to service', async () => {
    const result = await controller.requestDeletion(mockReq());
    expect(result).toHaveProperty('id', 'del1');
  });

  it('cancelDeletion delegates to service', async () => {
    const result = await controller.cancelDeletion(mockReq(), 'del1');
    expect(result).toEqual({ cancelled: true });
  });

  it('getMyRequests delegates to service', async () => {
    const result = await controller.getMyRequests(mockReq());
    expect(result).toHaveProperty('exports');
    expect(result).toHaveProperty('deletions');
  });
});

describe('GdprAdminController', () => {
  let controller: GdprAdminController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new GdprAdminController(mocks.gdprService as any);
  });

  it('getAccessLogs delegates to service', async () => {
    const result = await controller.getAccessLogs('u1', {} as any);
    expect(result).toHaveProperty('data');
    expect(mocks.gdprService.getAccessLogs).toHaveBeenCalledWith('u1', {});
  });
});
