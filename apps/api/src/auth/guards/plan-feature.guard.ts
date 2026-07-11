import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import type { PlanModule } from '@civicozero/shared';
import { PlanFeaturesService } from '../../plan-features/plan-features.service';
import { AuthenticatedUser } from '../types';
import { PLAN_FEATURE_KEY } from './plan-feature.decorator';

@Injectable()
export class PlanFeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [context.getHandler(), context.getClass()]);
    if (isPublic) {
      return true;
    }

    const required = this.reflector.getAllAndOverride<PlanModule | undefined>(PLAN_FEATURE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as AuthenticatedUser | undefined;
    if (!user?.studioId || user.role === 'superuser') {
      return true;
    }

    const features = await this.planFeatures.get(user.studioId);
    if (features.config[required]) {
      return true;
    }

    throw new ForbiddenException({
      statusCode: 403,
      code: 'PLAN_FEATURE_LOCKED',
      message: `Funzionalita non disponibile nel piano ${features.planName}`,
      meta: {
        feature: required,
        planId: features.planId,
        planName: features.planName,
        upgradeUrl: '/studio/upgrade',
      },
    });
  }
}
