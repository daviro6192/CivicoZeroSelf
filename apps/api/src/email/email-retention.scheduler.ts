import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class EmailRetentionScheduler {
  private readonly logger = new Logger(EmailRetentionScheduler.name);
  private readonly retentionDays: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.retentionDays = Number(config.get<string>('EMAIL_DEAD_JOB_RETENTION_DAYS') ?? '90');
  }

  @Cron(process.env.EMAIL_DEAD_JOB_PURGE_CRON || '0 4 * * *')
  async purgeDeadJobs(): Promise<void> {
    const cutoff = new Date(Date.now() - this.retentionDays * MS_PER_DAY);
    const result = await this.prisma.client.emailJob.deleteMany({
      where: { status: 'dead', createdAt: { lt: cutoff } },
    });
    if (result.count > 0) {
      this.logger.log(`Purged ${String(result.count)} dead email job(s) older than ${String(this.retentionDays)} days`);
    }
  }
}
