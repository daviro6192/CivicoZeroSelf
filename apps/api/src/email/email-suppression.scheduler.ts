import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class EmailSuppressionScheduler {
  private readonly logger = new Logger(EmailSuppressionScheduler.name);
  private readonly enabled: boolean;
  private readonly windowDays: number;
  private readonly threshold: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.enabled = (config.get<string>('EMAIL_AUTO_SUPPRESSION_ENABLED') ?? 'true') !== 'false';
    this.windowDays = Number(config.get<string>('EMAIL_AUTO_SUPPRESSION_WINDOW_DAYS') ?? '30');
    this.threshold = Number(config.get<string>('EMAIL_AUTO_SUPPRESSION_THRESHOLD') ?? '5');
  }

  @Cron(process.env.EMAIL_AUTO_SUPPRESSION_CRON || '0 3 * * *')
  async run(): Promise<void> {
    if (!this.enabled) {
      return;
    }

    const since = new Date(Date.now() - this.windowDays * MS_PER_DAY);
    const grouped = await this.prisma.client.emailJob.groupBy({
      by: ['recipientEmail'],
      where: { status: 'dead', createdAt: { gte: since } },
      _count: { _all: true },
    });

    let added = 0;
    for (const row of grouped) {
      if (row._count._all < this.threshold) {
        continue;
      }
      const normalized = row.recipientEmail.toLowerCase().trim();
      const existing = await this.prisma.client.emailSuppression.findUnique({ where: { email: normalized } });
      if (existing) {
        continue;
      }
      await this.prisma.client.emailSuppression.create({
        data: {
          email: normalized,
          reason: 'hard_failure',
          notes: `Auto-suppressed after ${String(row._count._all)} dead jobs in ${String(this.windowDays)} days`,
        },
      });
      added += 1;
    }

    if (added > 0) {
      this.logger.log(`Added ${String(added)} email(s) to suppression list from recurring dead jobs`);
    }
  }
}
