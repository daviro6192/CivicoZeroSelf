jest.mock('../../email/templates/render', () => ({
  renderPasswordReset: jest.fn(() => Promise.resolve('<html>reset</html>')),
  renderSecurityAlert: jest.fn(() => Promise.resolve('<html>alert</html>')),
  renderWelcomeRegistration: jest.fn(() => Promise.resolve('<html>welcome</html>')),
}));

import { UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { createHash } from 'crypto';
import { AuthService } from '../auth.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(() => Promise.resolve('hashed')),
  compare: jest.fn(() => Promise.resolve(true)),
}));

const bcrypt = jest.requireMock('bcrypt');

function createMocks() {
  const txClient = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(() => Promise.resolve({ id: 'u1', email: 'a@b.com', role: 'admin', studioId: 'st1' })),
    },
    plan: {
      findFirst: jest.fn(() => Promise.resolve({ id: 'plan1', isDefault: true })),
    },
    studio: {
      create: jest.fn(() => Promise.resolve({ id: 'st1', name: 'Studio' })),
    },
    consentRecord: {
      createMany: jest.fn(() => Promise.resolve({ count: 2 })),
    },
  };
  return {
    txClient,
    prisma: {
      client: {
        user: {
          findUnique: jest.fn(),
          findFirst: jest.fn(),
          create: jest.fn(() => Promise.resolve({ id: 'u1', email: 'a@b.com', role: 'admin', studioId: 'st1' })),
          update: jest.fn(() => Promise.resolve()),
        },
        plan: {
          findFirst: jest.fn(() => Promise.resolve({ id: 'plan1', isDefault: true })),
        },
        studio: {
          create: jest.fn(() => Promise.resolve({ id: 'st1', name: 'Studio' })),
        },
        consentRecord: {
          createMany: jest.fn(() => Promise.resolve({ count: 2 })),
        },
        $transaction: jest.fn((cb: (tx: typeof txClient) => Promise<unknown>) => cb(txClient)),
      },
    },
    tokenService: {
      generateTokenPair: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
      rotateRefreshToken: jest.fn(() => Promise.resolve({ accessToken: 'at2', refreshToken: 'rt2' })),
      storeSessionData: jest.fn(() => Promise.resolve()),
    },
    sessionService: {
      createSession: jest.fn(() => Promise.resolve('sess-1')),
      checkSessionLimit: jest.fn(() => Promise.resolve({ allowed: true })),
      destroySession: jest.fn(() => Promise.resolve()),
      destroyAllSessions: jest.fn(() => Promise.resolve()),
      disconnectOldest: jest.fn(() => Promise.resolve()),
      isNewDevice: jest.fn(() => Promise.resolve(false)),
    },
    config: {
      get: jest.fn(() => 'test-secret'),
      getOrThrow: jest.fn(() => 'https://app.test'),
    },
    emailQueue: {
      enqueue: jest.fn(() => Promise.resolve('job-1')),
    },
    redis: {
      set: jest.fn(() => Promise.resolve('OK')),
      get: jest.fn(() => Promise.resolve(null)),
    },
  };
}

describe('AuthService', () => {
  let service: AuthService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new AuthService(
      mocks.prisma as any,
      mocks.tokenService as any,
      mocks.sessionService as any,
      mocks.config as any,
      mocks.emailQueue as any,
      mocks.redis as any,
    );
    bcrypt.compare.mockResolvedValue(true);
  });

  describe('register', () => {
    it('creates studio and user then returns tokens', async () => {
      (mocks.txClient.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.register(
        {
          firstName: 'A',
          lastName: 'B',
          email: 'a@b.com',
          password: 'pw',
          studioName: 'S',
        },
        '1.2.3.4',
        'test-agent',
      );

      expect(result.accessToken).toBe('at');
      expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
      expect(mocks.txClient.studio.create).toHaveBeenCalled();
      expect(mocks.txClient.user.create).toHaveBeenCalled();
    });

    it('throws ConflictException on duplicate email', async () => {
      (mocks.txClient.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'existing',
        role: 'admin',
        roles: ['admin'],
      });

      await expect(
        service.register(
          { firstName: 'A', lastName: 'B', email: 'dup@b.com', password: 'pw', studioName: 'S' },
          '1.2.3.4',
          'test-agent',
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns tokens for valid credentials', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        role: 'admin',
        roles: ['admin'],
        studioId: 'st1',
        passwordHash: 'hashed',
        isActive: true,
        totpEnabled: false,
        email2faEnabled: false,
      });

      const result = await service.login('a@b.com', 'pw', '1.2.3.4', 'ua');
      expect(result.accessToken).toBe('at');
    });

    it('throws on invalid credentials', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.login('bad@x.com', 'pw', '1.2.3.4', 'ua')).rejects.toThrow(UnauthorizedException);
    });

    it('throws when password is wrong', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: 'hashed',
        isActive: true,
      });
      bcrypt.compare.mockResolvedValue(false);

      await expect(service.login('a@b.com', 'wrong', '1.2.3.4', 'ua')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('delegates to tokenService.rotateRefreshToken', async () => {
      const result = await service.refresh('old-rt');
      expect(result).toEqual({ accessToken: 'at2', refreshToken: 'rt2' });
    });
  });

  describe('forgotPassword', () => {
    it('enqueues reset email when user exists and stores hashed token', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
      });

      await service.forgotPassword('a@b.com');

      const updateCall = (mocks.prisma.client.user.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.where).toEqual({ id: 'u1' });
      const storedToken = updateCall.data.resetToken as string;
      expect(storedToken).toMatch(/^[a-f0-9]{64}$/);
      expect(mocks.emailQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'a@b.com',
          subject: 'Reimposta la tua password',
        }),
      );
    });

    it('does nothing when user does not exist', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(null);

      await service.forgotPassword('missing@b.com');

      expect(mocks.prisma.client.user.update).not.toHaveBeenCalled();
      expect(mocks.emailQueue.enqueue).not.toHaveBeenCalled();
    });
  });

  describe('resetPassword', () => {
    it('throws RESET_TOKEN_EXPIRED when token is expired', async () => {
      const rawToken = 'tok';
      const hashed = createHash('sha256').update(rawToken).digest('hex');
      (mocks.prisma.client.user.findFirst as jest.Mock).mockResolvedValue({
        id: 'u1',
        resetTokenExpiresAt: new Date(Date.now() - 10000),
      });

      await expect(service.resetPassword(rawToken, 'newpw')).rejects.toThrow(
        new BadRequestException('RESET_TOKEN_EXPIRED'),
      );
      expect(mocks.prisma.client.user.findFirst).toHaveBeenCalledWith({ where: { resetToken: hashed } });
    });

    it('throws RESET_TOKEN_INVALID when token does not match any user', async () => {
      (mocks.prisma.client.user.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.resetPassword('bogus', 'newpw')).rejects.toThrow(
        new BadRequestException('RESET_TOKEN_INVALID'),
      );
    });
  });
});
