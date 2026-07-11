import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { RatesService } from '../rates/rates.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { DelinquenciesService } from './delinquencies.service';

@Injectable()
export class DelinquenciesScheduler {
  private readonly logger = new Logger(DelinquenciesScheduler.name);

  constructor(
    private readonly config: ConfigService,
    @Inject(forwardRef(() => RatesService))
    private readonly ratesService: RatesService,
    private readonly delinquenciesService: DelinquenciesService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async handleDailyRecompute(): Promise<void> {
    const enabled = this.config.get<string>('DELINQUENCIES_CRON_ENABLED') ?? 'true';
    if (enabled === 'false') {
      return;
    }

    const buildings = await this.delinquenciesService.listActiveBuildings();

    const allowed = new Map<string, boolean>();
    for (const b of buildings) {
      let canRun = allowed.get(b.studioId);
      if (canRun === undefined) {
        canRun = await this.planFeatures.hasModule(b.studioId, 'moduleDelinquency');
        allowed.set(b.studioId, canRun);
      }
      if (!canRun) {
        continue;
      }
      try {
        await this.ratesService.calculateLateInterest(b.id, b.studioId);
        await this.delinquenciesService.recomputeForBuilding(b.id);
        await this.delinquenciesService.notifyDueForBuilding(b.id, b.studioId);
      } catch (err) {
        this.logger.error(`Failed to recompute delinquencies for building ${b.id}`, err);
      }
    }
  }
}
