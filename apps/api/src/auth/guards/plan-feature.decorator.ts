import { SetMetadata } from '@nestjs/common';
import type { PlanModule } from '@civicozero/shared';

export const PLAN_FEATURE_KEY = 'plan:feature';

export const PlanFeature = (mod: PlanModule): MethodDecorator & ClassDecorator => SetMetadata(PLAN_FEATURE_KEY, mod);
