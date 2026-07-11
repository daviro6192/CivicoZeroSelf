import { RolesGuard } from '../guards/roles.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';

function buildContext(
  user: { role: string } | undefined,
  metadata: { isPublic?: boolean; roles?: string[]; allAuthenticated?: boolean },
) {
  const handler = () => {};
  const cls = class {};
  const reflector = new Reflector();

  jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: unknown) => {
    if (key === 'isPublic') return metadata.isPublic ?? false;
    if (key === 'roles') return metadata.roles;
    if (key === 'allAuthenticated') return metadata.allAuthenticated ?? false;
    return undefined;
  });

  const request = { user } as any;
  const context = {
    getHandler: () => handler,
    getClass: () => cls,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  return { guard: new RolesGuard(reflector), context };
}

describe('RolesGuard permission matrix', () => {
  const roles = ['admin', 'staff', 'condomino', 'fornitore', 'superuser'] as const;

  describe('admin access', () => {
    it('can access routes requiring [admin]', () => {
      const { guard, context } = buildContext({ role: 'admin' }, { roles: ['admin'] });
      expect(guard.canActivate(context)).toBe(true);
    });

    it('can access routes requiring [admin, staff]', () => {
      const { guard, context } = buildContext({ role: 'admin' }, { roles: ['admin', 'staff'] });
      expect(guard.canActivate(context)).toBe(true);
    });
  });

  describe('staff access', () => {
    it('cannot access routes requiring [admin]', () => {
      const { guard, context } = buildContext({ role: 'staff' }, { roles: ['admin'] });
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('can access routes requiring [staff]', () => {
      const { guard, context } = buildContext({ role: 'staff' }, { roles: ['staff'] });
      expect(guard.canActivate(context)).toBe(true);
    });
  });

  describe('condomino access', () => {
    it('cannot access routes requiring [admin, staff]', () => {
      const { guard, context } = buildContext({ role: 'condomino' }, { roles: ['admin', 'staff'] });
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('can access routes requiring [condomino]', () => {
      const { guard, context } = buildContext({ role: 'condomino' }, { roles: ['condomino'] });
      expect(guard.canActivate(context)).toBe(true);
    });
  });

  describe('fornitore access', () => {
    it('can access routes requiring [fornitore]', () => {
      const { guard, context } = buildContext({ role: 'fornitore' }, { roles: ['fornitore'] });
      expect(guard.canActivate(context)).toBe(true);
    });
  });

  describe('superuser access', () => {
    it('cannot access routes requiring [admin] unless route includes superuser', () => {
      const { guard, context } = buildContext({ role: 'superuser' }, { roles: ['admin'] });
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });

  describe('edge cases', () => {
    it('no roles required and not allAuthenticated → denied', () => {
      for (const role of roles) {
        const { guard, context } = buildContext({ role }, { roles: undefined });
        expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      }
    });

    it('no roles required but allAuthenticated → any role can access', () => {
      for (const role of roles) {
        const { guard, context } = buildContext({ role }, { roles: undefined, allAuthenticated: true });
        expect(guard.canActivate(context)).toBe(true);
      }
    });

    it('empty roles array and not allAuthenticated → denied', () => {
      const { guard, context } = buildContext({ role: 'condomino' }, { roles: [] });
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('empty roles array but allAuthenticated → allowed', () => {
      const { guard, context } = buildContext({ role: 'condomino' }, { roles: [], allAuthenticated: true });
      expect(guard.canActivate(context)).toBe(true);
    });

    it('public route → anyone can access even without user', () => {
      const { guard, context } = buildContext(undefined, { isPublic: true });
      expect(guard.canActivate(context)).toBe(true);
    });

    it('no user in request → denied', () => {
      const { guard, context } = buildContext(undefined, { roles: ['admin'] });
      expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    });
  });
});
