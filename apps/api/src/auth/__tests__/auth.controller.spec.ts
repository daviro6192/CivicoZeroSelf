jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  LoginDto: class {},
  LoginConfirmDto: class {},
  RegisterDto: class {},
  AuthTokensDto: class {},
  ForgotPasswordDto: class {},
  ResetPasswordDto: class {},
  ActivateDto: class {},
  UpdateProfileDto: class {},
  UpdatePasswordDto: class {},
  UserProfileDto: class {},
  SessionDto: class {},
}));

jest.mock('otplib', () => ({
  authenticator: {
    generateSecret: jest.fn(),
    keyuri: jest.fn(),
    verify: jest.fn(),
  },
}));

jest.mock('qrcode', () => ({
  toDataURL: jest.fn(),
}));

import { AuthController } from '../auth.controller';

function createMocks() {
  return {
    authService: {
      register: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
      login: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
      loginConfirm: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
      refresh: jest.fn(() => Promise.resolve({ accessToken: 'at2', refreshToken: 'rt2' })),
      logout: jest.fn(() => Promise.resolve()),
      forgotPassword: jest.fn(() => Promise.resolve()),
      resetPassword: jest.fn(() => Promise.resolve()),
      activate: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
      getProfile: jest.fn(() => Promise.resolve({ id: 'u1', email: 'a@b.com' })),
      updateProfile: jest.fn(() => Promise.resolve({ id: 'u1', firstName: 'New' })),
      updatePassword: jest.fn(() => Promise.resolve()),
    },
    passwordService: {
      verify: jest.fn(() => Promise.resolve()),
    },
    totpService: {
      setupTotp: jest.fn(() => Promise.resolve({ secret: 's', qrCode: 'qr', otpauthUrl: 'url' })),
      verifyTotpSetup: jest.fn(() => Promise.resolve()),
      disableTotp: jest.fn(() => Promise.resolve()),
      verifyLoginTotp: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
      toggleEmail2fa: jest.fn(() => Promise.resolve()),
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
    clearCookie: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
  };
  return res;
}

describe('AuthController', () => {
  let controller: AuthController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const turnstileService = { verify: jest.fn(() => Promise.resolve()) };
    controller = new AuthController(
      mocks.authService as any,
      mocks.totpService as any,
      turnstileService as any,
      mocks.passwordService as any,
    );
  });

  it('delegates register and sets refresh token cookie', async () => {
    const res = mockRes();
    await controller.register(
      { firstName: 'A', lastName: 'B', email: 'a@b.com', password: 'pw', studioName: 'S' } as any,
      mockReq(),
      res,
    );
    expect(mocks.authService.register).toHaveBeenCalled();
    expect(res.cookie).toHaveBeenCalledWith('refreshToken', 'rt', expect.objectContaining({ httpOnly: true }));
    expect(res.json).toHaveBeenCalledWith(expect.not.objectContaining({ refreshToken: 'rt' }));
  });

  it('delegates login with ip and userAgent and sets cookie', async () => {
    const req = mockReq();
    const res = mockRes();
    await controller.login({ email: 'a@b.com', password: 'pw' } as any, req, res);
    expect(mocks.authService.login).toHaveBeenCalledWith('a@b.com', 'pw', '10.0.0.1', 'jest');
    expect(res.cookie).toHaveBeenCalledWith('refreshToken', 'rt', expect.objectContaining({ httpOnly: true }));
  });

  it('returns logout message and clears cookie', async () => {
    const res = mockRes();
    await controller.logout(mockReq(), res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Logged out' });
    expect(res.clearCookie).toHaveBeenCalledWith(
      'refreshToken',
      expect.objectContaining({ path: '/api/v1/auth/refresh' }),
    );
    expect(mocks.authService.logout).toHaveBeenCalledWith('s1');
  });

  it('delegates getProfile to authService', async () => {
    const result = await controller.getProfile(mockReq());
    expect(result).toEqual({ id: 'u1', email: 'a@b.com', role: 'admin' });
  });
});
