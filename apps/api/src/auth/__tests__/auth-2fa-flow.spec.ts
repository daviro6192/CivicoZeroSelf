jest.mock('bcrypt', () => ({
  hash: jest.fn(() => Promise.resolve('hashed')),
  compare: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('otplib', () => ({
  generateSecret: jest.fn(() => 'SECRET123'),
  generateURI: jest.fn(() => 'otpauth://totp/CivicoZero:a@b.com?secret=SECRET123'),
  verify: jest.fn(() => Promise.resolve({ valid: true })),
}));

jest.mock('qrcode', () => ({
  toDataURL: jest.fn(() => Promise.resolve('data:image/png;base64,qr')),
}));

import { AuthService } from '../auth.service';
import { TotpService } from '../totp/totp.service';

const otplib = jest.requireMock('otplib');

const baseUser = {
  id: 'u1',
  email: 'a@b.com',
  role: 'admin',
  roles: ['admin'],
  studioId: 'st1',
  passwordHash: 'hashed',
  isActive: true,
  totpEnabled: false,
  totpSecret: null,
  email2faEnabled: false,
};

function createMocks() {
  return {
    prisma: {
      client: {
        user: {
          findUnique: jest.fn(),
          update: jest.fn(() => Promise.resolve()),
        },
      },
    },
    redis: {
      set: jest.fn(() => Promise.resolve('OK')),
      get: jest.fn(),
      del: jest.fn(() => Promise.resolve(1)),
    },
    tokenService: {
      generateTokenPair: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
      storeSessionData: jest.fn(() => Promise.resolve()),
    },
    sessionService: {
      createSession: jest.fn(() => Promise.resolve('sess-1')),
      checkSessionLimit: jest.fn(() => Promise.resolve({ allowed: true })),
    },
    config: {
      get: jest.fn(() => 'test-secret'),
      getOrThrow: jest.fn(() => 'https://app.test'),
    },
    emailQueue: {
      enqueue: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('2FA flow integration', () => {
  let authService: AuthService;
  let totpService: TotpService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    authService = new AuthService(
      mocks.prisma as any,
      mocks.tokenService as any,
      mocks.sessionService as any,
      mocks.config as any,
      mocks.emailQueue as any,
      mocks.redis as any,
    );
    totpService = new TotpService(
      mocks.prisma as any,
      mocks.tokenService as any,
      mocks.sessionService as any,
      mocks.redis as any,
    );
    otplib.verify.mockResolvedValue({ valid: true });
  });

  describe('setup TOTP', () => {
    it('setupTotp returns secret and qr, verifyTotpSetup enables totp', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({ ...baseUser });
      (mocks.redis.get as jest.Mock).mockResolvedValue('SECRET123');

      const setup = await totpService.setupTotp('u1');
      expect(setup.secret).toBe('SECRET123');
      expect(setup.qrCode).toContain('data:image');
      expect(mocks.redis.set).toHaveBeenCalledWith('totp:setup:u1', 'SECRET123', 'EX', 600);

      await totpService.verifyTotpSetup('u1', '123456');
      expect(mocks.prisma.client.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { totpEnabled: true, totpSecret: 'SECRET123' } }),
      );
      expect(mocks.redis.del).toHaveBeenCalledWith('totp:setup:u1');
    });
  });

  describe('login with 2FA', () => {
    it('login returns requires2FA then verifyLoginTotp returns tokens', async () => {
      const userWith2FA = { ...baseUser, totpEnabled: true, totpSecret: 'SECRET123' };
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(userWith2FA);

      const loginResult = await authService.login('a@b.com', 'pw', '1.2.3.4', 'ua');
      expect(loginResult.requires2FA).toBe(true);
      expect(loginResult.accessToken).toBeDefined();
      expect(loginResult.refreshToken).toBe('');

      const tempToken = loginResult.accessToken;
      (mocks.redis.get as jest.Mock).mockResolvedValue('u1');

      const result = await totpService.verifyLoginTotp(tempToken, '123456', '1.2.3.4', 'ua');
      expect(result.accessToken).toBe('at');
      expect(result.refreshToken).toBe('rt');
      expect(mocks.redis.del).toHaveBeenCalledWith(`2fa:pending:${tempToken}`);
    });
  });

  describe('verifyLoginTotp respects session limits', () => {
    it('returns requiresSessionConfirm when session limit reached', async () => {
      const userWith2FA = { ...baseUser, totpEnabled: true, totpSecret: 'SECRET123' };
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(userWith2FA);
      (mocks.redis.get as jest.Mock).mockResolvedValue('u1');
      (mocks.sessionService.checkSessionLimit as jest.Mock).mockResolvedValue({
        allowed: false,
        sessions: [
          { id: 's1', ip: '1.2.3.4', userAgent: 'ua', createdAt: new Date(), lastActive: new Date(), current: false },
        ],
      });

      const result = await totpService.verifyLoginTotp('temp-tok', '123456', '1.2.3.4', 'ua');
      expect(result.requiresSessionConfirm).toBe(true);
      expect(result.accessToken).toBe('');
      expect(mocks.sessionService.createSession).not.toHaveBeenCalled();
    });
  });

  describe('loginConfirm with 2FA', () => {
    it('returns requires2FA when user has totp enabled', async () => {
      const userWith2FA = { ...baseUser, totpEnabled: true, totpSecret: 'SECRET123' };
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(userWith2FA);

      const result = await authService.loginConfirm({
        email: 'a@b.com',
        password: 'pw',
        forceDisconnect: false,
        ip: '1.2.3.4',
        userAgent: 'ua',
      });
      expect(result.requires2FA).toBe(true);
      expect(mocks.sessionService.createSession).not.toHaveBeenCalled();
    });
  });

  describe('login with invalid 2FA code', () => {
    it('verifyLoginTotp throws TWO_FA_INVALID on wrong code', async () => {
      const userWith2FA = { ...baseUser, totpEnabled: true, totpSecret: 'SECRET123' };
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(userWith2FA);
      (mocks.redis.get as jest.Mock).mockResolvedValue('u1');
      otplib.verify.mockResolvedValue({ valid: false });

      await expect(totpService.verifyLoginTotp('temp-tok', 'wrong', '1.2.3.4', 'ua')).rejects.toThrow('TWO_FA_INVALID');
    });
  });

  describe('disable TOTP', () => {
    it('disableTotp with valid code sets totpEnabled=false and totpSecret=null', async () => {
      const userWith2FA = { ...baseUser, totpEnabled: true, totpSecret: 'SECRET123' };
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(userWith2FA);

      await totpService.disableTotp('u1', '123456');
      expect(mocks.prisma.client.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { totpEnabled: false, totpSecret: null } }),
      );
    });
  });

  describe('email 2FA toggle', () => {
    it('toggleEmail2fa(true) updates user', async () => {
      await totpService.toggleEmail2fa('u1', true);
      expect(mocks.prisma.client.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { email2faEnabled: true } }),
      );
    });
  });
});
