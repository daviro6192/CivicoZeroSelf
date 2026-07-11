jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  AuthTokensDto: class {},
}));

import { PasskeyController } from '../passkey.controller';

function createMocks() {
  return {
    passkeyService: {
      listPasskeys: jest.fn(() => Promise.resolve([])),
      generateRegistration: jest.fn(() => Promise.resolve({ challenge: 'ch' })),
      verifyRegistration: jest.fn(() => Promise.resolve({ id: 'pk1' })),
      deletePasskey: jest.fn(() => Promise.resolve()),
      generateLoginOptions: jest.fn(() => Promise.resolve({ challenge: 'ch', userId: 'u1' })),
      verifyLogin: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
    },
    passwordService: {
      verify: jest.fn(() => Promise.resolve()),
    },
  };
}

function mockReq(overrides: Record<string, unknown> = {}) {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId: 'st1', sessionId: 's1' },
    headers: { 'user-agent': 'jest' },
    ip: '10.0.0.1',
    cookies: {},
    ...overrides,
  } as any;
}

function mockRes() {
  const res: any = {
    cookie: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
  };
  return res;
}

describe('PasskeyController', () => {
  let controller: PasskeyController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new PasskeyController(mocks.passkeyService as any, mocks.passwordService as any);
  });

  it('delegates passkey login options', async () => {
    const result = await controller.passkeyLoginOptions({ email: 'a@b.com' });
    expect(mocks.passkeyService.generateLoginOptions).toHaveBeenCalledWith('a@b.com');
    expect(result).toEqual({ challenge: 'ch', userId: 'u1' });
  });

  it('delegates passkey login verify and sets cookie', async () => {
    const res = mockRes();
    const body = { response: { id: 'cred1' }, userId: 'u1' };
    await controller.passkeyLoginVerify(body as any, mockReq(), res);
    expect(mocks.passkeyService.verifyLogin).toHaveBeenCalled();
    expect(res.cookie).toHaveBeenCalledWith('refreshToken', 'rt', expect.objectContaining({ httpOnly: true }));
  });

  it('lists passkeys for authenticated user', async () => {
    await controller.listPasskeys(mockReq());
    expect(mocks.passkeyService.listPasskeys).toHaveBeenCalledWith('u1');
  });

  it('generates registration options', async () => {
    await controller.registerPasskey(mockReq());
    expect(mocks.passkeyService.generateRegistration).toHaveBeenCalledWith('u1', 'a@b.com');
  });

  it('deletes passkey after password verification', async () => {
    await controller.deletePasskey(mockReq(), 'pk1', { currentPassword: 'password' });
    expect(mocks.passwordService.verify).toHaveBeenCalledWith('u1', 'password');
    expect(mocks.passkeyService.deletePasskey).toHaveBeenCalledWith('u1', 'pk1');
  });
});
