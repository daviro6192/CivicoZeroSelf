import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { TokenService } from '../token.service';

function createRedisMock() {
  const store = new Map<string, string>();
  const sets = new Map<string, Set<string>>();
  return {
    get: jest.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    set: jest.fn((...args: unknown[]) => {
      const [key, value] = args as [string, string];
      store.set(key, value);
      return Promise.resolve('OK');
    }),
    del: jest.fn((key: string) => {
      store.delete(key);
      sets.delete(key);
      return Promise.resolve(1);
    }),
    sadd: jest.fn((key: string, member: string) => {
      if (!sets.has(key)) sets.set(key, new Set());
      sets.get(key)!.add(member);
      return Promise.resolve(1);
    }),
    smembers: jest.fn((key: string) => Promise.resolve([...(sets.get(key) ?? [])])),
    expire: jest.fn(() => Promise.resolve(1)),
  };
}

describe('TokenService', () => {
  let service: TokenService;
  let redis: ReturnType<typeof createRedisMock>;

  beforeEach(() => {
    const jwt = { sign: jest.fn(() => 'signed-token') } as unknown as JwtService;
    const config = { get: jest.fn(() => '7d') } as unknown as ConfigService;
    redis = createRedisMock();
    service = new TokenService(jwt, config, redis as any);
  });

  it('generates a token pair', async () => {
    const result = await service.generateTokenPair({
      sub: 'user-1',
      email: 'test@test.com',
      role: 'admin',
      studioId: 'studio-1',
      sessionId: 'session-1',
    });

    expect(result.accessToken).toBe('signed-token');
    expect(result.refreshToken).toBeDefined();
    expect(redis.set).toHaveBeenCalled();
  });

  it('rejects invalid refresh token', async () => {
    await expect(service.rotateRefreshToken('invalid-token')).rejects.toThrow();
  });

  it('throws and invalidates session on corrupted session JSON during rotation', async () => {
    const pair = await service.generateTokenPair({
      sub: 'user-1',
      email: 'test@test.com',
      role: 'admin',
      studioId: 'studio-1',
      sessionId: 'session-1',
    });

    await redis.set('session:data:session-1', 'not-valid-json');

    await expect(service.rotateRefreshToken(pair.refreshToken)).rejects.toThrow(UnauthorizedException);
    expect(redis.del).toHaveBeenCalledWith('session:data:session-1');
  });

  it('returns null and cleans up corrupted refresh token data', async () => {
    await redis.set('refresh:corrupted-token', '{bad-json');

    await expect(service.rotateRefreshToken('corrupted-token')).rejects.toThrow(UnauthorizedException);
    expect(redis.del).toHaveBeenCalledWith('refresh:corrupted-token');
  });
});
