import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PasskeyService } from '../passkey.service';

jest.mock('@simplewebauthn/server', () => ({
  generateRegistrationOptions: jest.fn(() =>
    Promise.resolve({ challenge: 'ch1', rp: {}, user: {}, pubKeyCredParams: [] }),
  ),
  verifyRegistrationResponse: jest.fn(() =>
    Promise.resolve({
      verified: true,
      registrationInfo: {
        credential: { id: 'cred1', publicKey: new Uint8Array([1, 2, 3]), counter: 0, transports: [] },
        credentialDeviceType: 'singleDevice',
        credentialBackedUp: false,
      },
    }),
  ),
  generateAuthenticationOptions: jest.fn(() =>
    Promise.resolve({ challenge: 'auth-ch1', rpId: 'localhost', allowCredentials: [] }),
  ),
  verifyAuthenticationResponse: jest.fn(() =>
    Promise.resolve({
      verified: true,
      authenticationInfo: { newCounter: 1, credentialID: 'cred1' },
    }),
  ),
}));

const simplewebauthn = jest.requireMock('@simplewebauthn/server');

function createMocks() {
  return {
    prisma: {
      client: {
        passkey: {
          findMany: jest.fn(() => Promise.resolve([])),
          findUnique: jest.fn(),
          create: jest.fn(() =>
            Promise.resolve({
              id: 'pk1',
              name: 'My Key',
              deviceType: 'singleDevice',
              backedUp: false,
              createdAt: new Date(),
            }),
          ),
          delete: jest.fn(() => Promise.resolve()),
          update: jest.fn(() => Promise.resolve()),
        },
        user: {
          findUnique: jest.fn(),
        },
      },
    },
    config: {
      get: jest.fn((key: string) => {
        const map: Record<string, string> = {
          PASSKEY_RP_ID: 'localhost',
          PASSKEY_ORIGIN: 'http://localhost:3001',
        };
        return map[key];
      }),
    },
    redis: {
      set: jest.fn(() => Promise.resolve('OK')),
      get: jest.fn(() => Promise.resolve('ch1')),
      del: jest.fn(() => Promise.resolve(1)),
    },
    authService: {
      createAuthSession: jest.fn(() => Promise.resolve({ accessToken: 'at', refreshToken: 'rt' })),
    },
  };
}

describe('PasskeyService', () => {
  let service: PasskeyService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new PasskeyService(
      mocks.prisma as any,
      mocks.config as any,
      mocks.redis as any,
      mocks.authService as any,
    );
  });

  describe('listPasskeys', () => {
    it('returns empty array when user has no passkeys', async () => {
      const result = await service.listPasskeys('u1');
      expect(result).toEqual([]);
      expect(mocks.prisma.client.passkey.findMany).toHaveBeenCalledWith({
        where: { userId: 'u1' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('maps passkeys to info objects', async () => {
      const now = new Date();
      (mocks.prisma.client.passkey.findMany as jest.Mock).mockResolvedValue([
        { id: 'pk1', name: 'Key 1', deviceType: 'singleDevice', backedUp: false, createdAt: now },
      ]);

      const result = await service.listPasskeys('u1');
      expect(result).toEqual([
        { id: 'pk1', name: 'Key 1', deviceType: 'singleDevice', backedUp: false, createdAt: now },
      ]);
    });
  });

  describe('generateRegistration', () => {
    it('generates options and stores challenge in redis', async () => {
      const result = await service.generateRegistration('u1', 'a@b.com');
      expect(result).toHaveProperty('challenge');
      expect(mocks.redis.set).toHaveBeenCalledWith('passkey:challenge:u1', 'ch1', 'EX', 300);
    });
  });

  describe('verifyRegistration', () => {
    it('verifies and creates passkey record', async () => {
      const response = { id: 'cred1', rawId: 'raw', type: 'public-key', response: {} };
      const result = await service.verifyRegistration('u1', response as any, 'My Key');
      expect(result.id).toBe('pk1');
      expect(mocks.prisma.client.passkey.create).toHaveBeenCalled();
      expect(mocks.redis.del).toHaveBeenCalledWith('passkey:challenge:u1');
    });

    it('throws when challenge expired', async () => {
      (mocks.redis.get as jest.Mock).mockResolvedValue(null);

      await expect(service.verifyRegistration('u1', {} as any, 'Key')).rejects.toThrow(BadRequestException);
    });

    it('throws when verification fails', async () => {
      simplewebauthn.verifyRegistrationResponse.mockResolvedValueOnce({ verified: false });

      await expect(service.verifyRegistration('u1', {} as any, 'Key')).rejects.toThrow(BadRequestException);
    });
  });

  describe('deletePasskey', () => {
    it('deletes passkey owned by user', async () => {
      (mocks.prisma.client.passkey.findUnique as jest.Mock).mockResolvedValue({ id: 'pk1', userId: 'u1' });

      await service.deletePasskey('u1', 'pk1');
      expect(mocks.prisma.client.passkey.delete).toHaveBeenCalledWith({ where: { id: 'pk1' } });
    });

    it('throws when passkey not found', async () => {
      (mocks.prisma.client.passkey.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.deletePasskey('u1', 'pk1')).rejects.toThrow(NotFoundException);
    });

    it('throws when passkey belongs to another user', async () => {
      (mocks.prisma.client.passkey.findUnique as jest.Mock).mockResolvedValue({ id: 'pk1', userId: 'u2' });

      await expect(service.deletePasskey('u1', 'pk1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('generateLoginOptions', () => {
    it('generates authentication options and stores challenge', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        isActive: true,
      });
      (mocks.prisma.client.passkey.findMany as jest.Mock).mockResolvedValue([
        { id: 'pk1', credentialId: 'cred1', transports: ['internal'] },
      ]);

      const result = await service.generateLoginOptions('a@b.com');
      expect(result).toHaveProperty('challenge', 'auth-ch1');
      expect(result).toHaveProperty('userId', 'u1');
      expect(mocks.redis.set).toHaveBeenCalledWith('passkey:auth:u1', 'auth-ch1', 'EX', 300);
    });

    it('throws when user not found', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.generateLoginOptions('no@user.com')).rejects.toThrow(UnauthorizedException);
    });

    it('throws when user has no passkeys', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        isActive: true,
      });
      (mocks.prisma.client.passkey.findMany as jest.Mock).mockResolvedValue([]);

      await expect(service.generateLoginOptions('a@b.com')).rejects.toThrow(BadRequestException);
    });
  });

  describe('verifyLogin', () => {
    const authResponse = { id: 'cred1', rawId: 'raw', type: 'public-key', response: {} };

    it('verifies authentication and creates session', async () => {
      (mocks.redis.get as jest.Mock).mockResolvedValue('auth-ch1');
      (mocks.prisma.client.passkey.findUnique as jest.Mock).mockResolvedValue({
        id: 'pk1',
        userId: 'u1',
        credentialId: 'cred1',
        publicKey: Buffer.from([1, 2, 3]),
        counter: BigInt(0),
        transports: ['internal'],
      });
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        role: 'admin',
        roles: ['admin'],
        studioId: 'st1',
        isActive: true,
      });

      const result = await service.verifyLogin({ response: authResponse as any, userId: 'u1' }, '10.0.0.1', 'jest');
      expect(result).toEqual({ accessToken: 'at', refreshToken: 'rt' });
      expect(mocks.prisma.client.passkey.update).toHaveBeenCalledWith({
        where: { id: 'pk1' },
        data: { counter: BigInt(1) },
      });
      expect(mocks.redis.del).toHaveBeenCalledWith('passkey:auth:u1');
      expect(mocks.authService.createAuthSession).toHaveBeenCalledWith({
        userId: 'u1',
        email: 'a@b.com',
        role: 'admin',
        roles: ['admin'],
        studioId: 'st1',
        ip: '10.0.0.1',
        userAgent: 'jest',
      });
    });

    it('throws when challenge expired', async () => {
      (mocks.prisma.client.passkey.findUnique as jest.Mock).mockResolvedValue({
        id: 'pk1',
        userId: 'u1',
        credentialId: 'cred1',
        publicKey: Buffer.from([1, 2, 3]),
        counter: BigInt(0),
        transports: ['internal'],
      });
      (mocks.redis.get as jest.Mock).mockResolvedValue(null);

      await expect(
        service.verifyLogin({ response: authResponse as any, userId: 'u1' }, '10.0.0.1', 'jest'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when passkey not found', async () => {
      (mocks.redis.get as jest.Mock).mockResolvedValue('auth-ch1');
      (mocks.prisma.client.passkey.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.verifyLogin({ response: authResponse as any, userId: 'u1' }, '10.0.0.1', 'jest'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws when verification fails', async () => {
      (mocks.redis.get as jest.Mock).mockResolvedValue('auth-ch1');
      (mocks.prisma.client.passkey.findUnique as jest.Mock).mockResolvedValue({
        id: 'pk1',
        userId: 'u1',
        credentialId: 'cred1',
        publicKey: Buffer.from([1, 2, 3]),
        counter: BigInt(0),
        transports: [],
      });
      simplewebauthn.verifyAuthenticationResponse.mockResolvedValueOnce({ verified: false });

      await expect(
        service.verifyLogin({ response: authResponse as any, userId: 'u1' }, '10.0.0.1', 'jest'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
