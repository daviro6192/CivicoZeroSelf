import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { notifySupplierRatingsBatch } from './suppliers.notifications';

@Injectable()
export class SupplierRatingsScheduler {
  private readonly logger = new Logger(SupplierRatingsScheduler.name);
  private readonly enabled: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    config: ConfigService,
  ) {
    this.enabled = (config.get<string>('SUPPLIER_RATINGS_BATCH_ENABLED') ?? 'true') !== 'false';
  }

  @Cron(process.env.SUPPLIER_RATINGS_BATCH_CRON || '0 8 * * *')
  async run(): Promise<void> {
    if (!this.enabled) {
      return;
    }

    const suppliers = await this.prisma.client.supplier.findMany({
      where: { isActive: true, ratingsCount: { gt: 0 } },
      select: { id: true, studioId: true, rating: true, ratingsCount: true, lastRatingNotificationAt: true },
    });

    let sent = 0;
    for (const supplier of suppliers) {
      const newCount = await this.countNewRatingsSince(supplier.id, supplier.lastRatingNotificationAt);
      if (newCount === 0) {
        continue;
      }
      await notifySupplierRatingsBatch({
        prisma: this.prisma,
        emailQueue: this.emailQueue,
        supplierId: supplier.id,
        newCount,
        averageRating: supplier.rating ? Number(supplier.rating) : 0,
        totalCount: supplier.ratingsCount,
        studioId: supplier.studioId,
      });
      await this.prisma.client.supplier.update({
        where: { id: supplier.id },
        data: { lastRatingNotificationAt: new Date() },
      });
      sent += 1;
    }

    if (sent > 0) {
      this.logger.log(`Sent ${String(sent)} supplier rating digest email(s)`);
    }
  }

  private async countNewRatingsSince(supplierId: string, since: Date | null): Promise<number> {
    const where = since ? { supplierId, updatedAt: { gt: since } } : { supplierId };
    return this.prisma.client.supplierRating.count({ where });
  }
}
