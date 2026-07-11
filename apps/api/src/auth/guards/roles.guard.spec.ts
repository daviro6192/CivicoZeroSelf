import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

function guardWith(
  meta: { isPublic?: boolean; roles?: string[]; allAuthenticated?: boolean },
  user?: unknown,
): { guard: RolesGuard; ctx: ExecutionContext } {
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: unknown) => {
    if (key === 'isPublic') {return meta.isPublic;}
    if (key === 'roles') {return meta.roles;}
    if (key === 'allAuthenticated') {return meta.allAuthenticated;}
    return undefined;
  });
  const guard = new RolesGuard(reflector);
  const ctx = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
  return { guard, ctx };
}

describe('RolesGuard', () => {
  it('returns true for public route', () => {
    const { guard, ctx } = guardWith({ isPublic: true });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('returns true when allAuthenticated and user present', () => {
    const { guard, ctx } = guardWith({ allAuthenticated: true }, { role: 'admin' });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('throws ForbiddenException with italian message when role does not match', () => {
    const { guard, ctx } = guardWith({ roles: ['admin'] }, { role: 'condomino' });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    try {
      guard.canActivate(ctx);
    } catch (err) {
      expect((err as ForbiddenException).message).toContain('Permessi insufficienti');
    }
  });

  it('throws UnauthorizedException with italian message when no user', () => {
    const { guard, ctx } = guardWith({ roles: ['admin'] }, undefined);
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it('returns true when user role matches required', () => {
    const { guard, ctx } = guardWith({ roles: ['admin', 'staff'] }, { role: 'admin' });
    expect(guard.canActivate(ctx)).toBe(true);
  });
});
