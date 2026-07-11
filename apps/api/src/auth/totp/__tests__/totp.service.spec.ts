import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { TotpService } from '../totp.service';

jest.mock('otplib', () => ({
  generateSecret: jest.fn(() => 'SECRET123'),
  generateURI: jest.fn(() => 'otpauth://totp/CivicoZero:a@b.com?secret=SECRET123'),
  verify: jest.fn(() => Promise.resolve({ valid: true })),
}));

jest.mock('qrcode', () => ({
  toDataURL: jest.fn(() => Promise.resolve('data:image/png;base64,qr')),
}));

const otplib = jest.requireMock('otplib');

function createMocks() {
  return {
    prisma: {
      client: {
        user: {
          findUnique: jest.fn(() =>
            Promise.resolve({
              id: 'u1',
              email: 'a@b.com',
              totpEnabled: false,
              totpSecret: null,
              role: 'admin',
              studioId: 'st1',
            }),
          ),
          update: jest.fn(() => Promise.resolve()),
        },
      },
    },
    tokenService: {
      generateTokenPair: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
      storeSessionData: jest.fn(() => Promise.resolve()),
    },
    sessionService: {
      createSession: jest.fn(() => Promise.resolve('sess-1')),
    },
    redis: {
      set: jest.fn(() => Promise.resolve('OK')),
      get: jest.fn(() => Promise.resolve('SECRET123')),
      del: jest.fn(() => Promise.resolve(1)),
    },
  };
}

describe('TotpService', () => {
  let service: TotpService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new TotpService(
      mocks.prisma as any,
      mocks.tokenService as any,
      mocks.sessionService as any,
      mocks.redis as any,
    );
    otplib.verify.mockResolvedValue({ valid: true });
  });

  it('setupTotp returns secret, qrCode and otpauthUrl', async () => {
    const result = await service.setupTotp('u1');
    expect(result.secret).toBe('SECRET123');
    expect(result.qrCode).toContain('data:image');
    expect(result.otpauthUrl).toContain('otpauth://');
    expect(mocks.redis.set).toHaveBeenCalled();
  });

  it('setupTotp throws when user not found', async () => {
    (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(null);
    await expect(service.setupTotp('bad')).rejects.toThrow(BadRequestException);
  });

  it('setupTotp throws when totp already enabled', async () => {
    (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      totpEnabled: true,
      totpSecret: 'existing',
    });
    await expect(service.setupTotp('u1')).rejects.toThrow(BadRequestException);
  });

  it('verifyTotpSetup enables totp when code is valid', async () => {
    await service.verifyTotpSetup('u1', '123456');
    expect(mocks.prisma.client.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { totpEnabled: true, totpSecret: 'SECRET123' } }),
    );
    expect(mocks.redis.del).toHaveBeenCalled();
  });

  it('verifyTotpSetup throws when setup expired', async () => {
    (mocks.redis.get as jest.Mock).mockResolvedValue(null);
    await expect(service.verifyTotpSetup('u1', '123456')).rejects.toThrow(BadRequestException);
  });

  it('verifyTotpSetup throws when code is invalid', async () => {
    otplib.verify.mockResolvedValue({ valid: false });
    await expect(service.verifyTotpSetup('u1', 'bad')).rejects.toThrow(BadRequestException);
  });

  it('disableTotp throws when totp not enabled', async () => {
    (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({ id: 'u1', totpSecret: null });
    await expect(service.disableTotp('u1', '123456')).rejects.toThrow(BadRequestException);
  });

  it('verifyLoginTotp throws when tempToken expired', async () => {
    (mocks.redis.get as jest.Mock).mockResolvedValue(null);
    await expect(service.verifyLoginTotp('bad-token', '123456', '1.2.3.4', 'ua')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('toggleEmail2fa updates user', async () => {
    await service.toggleEmail2fa('u1', true);
    expect(mocks.prisma.client.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { email2faEnabled: true } }),
    );
  });
});
