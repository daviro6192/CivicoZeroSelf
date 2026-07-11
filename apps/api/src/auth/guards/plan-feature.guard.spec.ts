import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PlanFeatureGuard } from './plan-feature.guard';
import { PLAN_FEATURE_KEY } from './plan-feature.decorator';
import type { PlanFeaturesService } from '../../plan-features/plan-features.service';

function makeContext(user: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    getHandler: () => null,
    getClass: () => null,
  } as unknown as ExecutionContext;
}

function makeReflector(values: { isPublic?: boolean; planFeature?: string }): Reflector {
  return {
    getAllAndOverride: jest.fn((key: string) => {
      if (key === 'isPublic') {
        return values.isPublic;
      }
      if (key === PLAN_FEATURE_KEY) {
        return values.planFeature;
      }
      return undefined;
    }),
  } as unknown as Reflector;
}

function makePlanFeatures(features: Record<string, boolean>, name = 'Pro'): PlanFeaturesService {
  return {
    get: jest.fn(() => Promise.resolve({ planId: 'p1', planName: name, config: features })),
  } as unknown as PlanFeaturesService;
}

describe('PlanFeatureGuard', () => {
  it('passes when isPublic', async () => {
    const guard = new PlanFeatureGuard(makeReflector({ isPublic: true }), makePlanFeatures({}));
    await expect(guard.canActivate(makeContext({ studioId: 'st1' }))).resolves.toBe(true);
  });

  it('passes when no decorator on handler', async () => {
    const guard = new PlanFeatureGuard(makeReflector({}), makePlanFeatures({}));
    await expect(guard.canActivate(makeContext({ studioId: 'st1' }))).resolves.toBe(true);
  });

  it('passes when user has no studioId', async () => {
    const guard = new PlanFeatureGuard(makeReflector({ planFeature: 'moduleFinance' }), makePlanFeatures({}));
    await expect(guard.canActivate(makeContext(undefined))).resolves.toBe(true);
  });

  it('passes when user is superuser regardless of plan', async () => {
    const planFeatures = makePlanFeatures({ moduleFinance: false });
    const guard = new PlanFeatureGuard(makeReflector({ planFeature: 'moduleFinance' }), planFeatures);
    await expect(guard.canActivate(makeContext({ studioId: 'st1', role: 'superuser' }))).resolves.toBe(true);
  });

  it('passes when module enabled in plan', async () => {
    const planFeatures = makePlanFeatures({ moduleFinance: true });
    const guard = new PlanFeatureGuard(makeReflector({ planFeature: 'moduleFinance' }), planFeatures);
    await expect(guard.canActivate(makeContext({ studioId: 'st1' }))).resolves.toBe(true);
  });

  it('throws PLAN_FEATURE_LOCKED when module disabled', async () => {
    const planFeatures = makePlanFeatures({ moduleFinance: false }, 'Free');
    const guard = new PlanFeatureGuard(makeReflector({ planFeature: 'moduleFinance' }), planFeatures);
    await expect(guard.canActivate(makeContext({ studioId: 'st1' }))).rejects.toThrow(ForbiddenException);
    try {
      await guard.canActivate(makeContext({ studioId: 'st1' }));
    } catch (e) {
      const response = (e as ForbiddenException).getResponse() as { code: string; meta: { feature: string } };
      expect(response.code).toBe('PLAN_FEATURE_LOCKED');
      expect(response.meta.feature).toBe('moduleFinance');
    }
  });
});
