import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { notifyRateDueSoon } from './rates.notifications';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const REMINDER_DAYS = 7;

@Injectable()
export class RatesScheduler {
  private readonly logger = new Logger(RatesScheduler.name);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  @Cron(process.env.RATES_DUE_SOON_CRON || '0 8 * * *')
  async sendDueSoonReminders(): Promise<void> {
    const enabled = this.config.get<string>('RATES_DUE_SOON_CRON_ENABLED') ?? 'true';
    if (enabled === 'false') {
      return;
    }

    const windowStart = new Date(Date.now() + REMINDER_DAYS * MS_PER_DAY);
    windowStart.setHours(0, 0, 0, 0);
    const windowEnd = new Date(windowStart.getTime() + MS_PER_DAY);

    const rates = await this.prisma.client.rate.findMany({
      where: {
        status: { in: ['unpaid', 'partially_paid', 'due_soon'] },
        dueDate: { gte: windowStart, lt: windowEnd },
      },
      select: { id: true, building: { select: { studioId: true } } },
    });

    const allowed = new Map<string, boolean>();
    for (const rate of rates) {
      const studioId = rate.building.studioId;
      let canRun = allowed.get(studioId);
      if (canRun === undefined) {
        canRun = await this.planFeatures.hasModule(studioId, 'moduleFinance');
        allowed.set(studioId, canRun);
      }
      if (!canRun) {
        continue;
      }
      try {
        await notifyRateDueSoon({
          prisma: this.prisma,
          transactionalEmail: this.transactionalEmail,
          rateId: rate.id,
          daysToDue: REMINDER_DAYS,
        });
      } catch (err) {
        this.logger.error(`Failed to send rate due-soon reminder for rate ${rate.id}`, err);
      }
    }
  }
}
