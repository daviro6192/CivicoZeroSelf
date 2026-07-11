import { Module, Global } from '@nestjs/common';
import { PlanFeaturesService } from './plan-features.service';

@Global()
@Module({
  providers: [PlanFeaturesService],
  exports: [PlanFeaturesService],
})
export class PlanFeaturesModule {}
