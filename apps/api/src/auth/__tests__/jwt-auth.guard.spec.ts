import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

function createGuard(isPublic: boolean) {
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(isPublic);

  const redis = {
    get: jest.fn(() => Promise.resolve(null)) as jest.Mock,
  };

  const guard = new JwtAuthGuard(reflector, redis as any);

  const request = { user: { id: 'u1', sessionId: 's1' } };

  const context = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;

  return { guard, context, redis, request };
}

describe('JwtAuthGuard', () => {
  it('allows public routes without auth', async () => {
    const { guard, context } = createGuard(true);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('canActivate checks blacklist after authentication', async () => {
    const { guard, context, redis } = createGuard(false);
    jest.spyOn(Object.getPrototypeOf(Object.getPrototypeOf(guard)), 'canActivate').mockResolvedValue(true);
    await guard.canActivate(context);
    expect(redis.get).toHaveBeenCalledWith('session:blacklist:s1');
  });

  it('canActivate throws when session is blacklisted', async () => {
    const { guard, context, redis } = createGuard(false);
    jest.spyOn(Object.getPrototypeOf(Object.getPrototypeOf(guard)), 'canActivate').mockResolvedValue(true);
    redis.get.mockResolvedValue('revoked');
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('handleRequest throws when no user', () => {
    const { guard } = createGuard(false);
    expect(() => guard.handleRequest(null, null)).toThrow(UnauthorizedException);
  });

  it('handleRequest returns user when valid', () => {
    const { guard } = createGuard(false);
    const user = { id: 'u1', sessionId: 's1' };
    expect(guard.handleRequest(null, user)).toBe(user);
  });

  it('handleRequest throws on error', () => {
    const { guard } = createGuard(false);
    expect(() => guard.handleRequest(new Error('fail'), { id: 'u1' })).toThrow(UnauthorizedException);
  });
});
