import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../guards/roles.guard';

function createContext(
  user: { role: string } | undefined,
  isPublic: boolean,
  roles: string[],
  allAuthenticated = false,
): { context: ExecutionContext; reflector: Reflector } {
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: unknown) => {
    if (key === 'isPublic') return isPublic;
    if (key === 'roles') return roles;
    if (key === 'allAuthenticated') return allAuthenticated;
    return undefined;
  });

  const context = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;

  return { context, reflector };
}

describe('RolesGuard', () => {
  it('allows public routes', () => {
    const { context, reflector } = createContext(undefined, true, []);
    expect(new RolesGuard(reflector).canActivate(context)).toBe(true);
  });

  it('denies when no roles and not allAuthenticated', () => {
    const { context, reflector } = createContext({ role: 'admin' }, false, []);
    expect(() => new RolesGuard(reflector).canActivate(context)).toThrow(ForbiddenException);
  });

  it('allows when no roles but allAuthenticated', () => {
    const { context, reflector } = createContext({ role: 'admin' }, false, [], true);
    expect(new RolesGuard(reflector).canActivate(context)).toBe(true);
  });

  it('allows matching role', () => {
    const { context, reflector } = createContext({ role: 'admin' }, false, ['admin', 'staff']);
    expect(new RolesGuard(reflector).canActivate(context)).toBe(true);
  });

  it('denies non-matching role', () => {
    const { context, reflector } = createContext({ role: 'condomino' }, false, ['admin']);
    expect(() => new RolesGuard(reflector).canActivate(context)).toThrow(ForbiddenException);
  });

  it('denies when no user present', () => {
    const { context, reflector } = createContext(undefined, false, ['admin']);
    expect(() => new RolesGuard(reflector).canActivate(context)).toThrow(UnauthorizedException);
  });
});
