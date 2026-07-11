import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderSubscriptionExpiring } from '../email/templates/render';
import { findStudioAdmin, fmtDate } from './webhook.emails';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const REMINDER_DAYS = [30, 7, 1] as const;

@Injectable()
export class BillingScheduler {
  private readonly logger = new Logger(BillingScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  @Cron(process.env.BILLING_EXPIRING_CRON || '0 8 * * *')
  async sendExpiringReminders(): Promise<void> {
    for (const days of REMINDER_DAYS) {
      await this.sendRemindersForWindow(days);
    }
  }

  private async sendRemindersForWindow(days: number): Promise<void> {
    const windowStart = new Date(Date.now() + days * MS_PER_DAY);
    windowStart.setHours(0, 0, 0, 0);
    const windowEnd = new Date(windowStart.getTime() + MS_PER_DAY);

    const subscriptions = await this.prisma.client.subscription.findMany({
      where: {
        status: 'active',
        cancelAt: null,
        currentPeriodEnd: { gte: windowStart, lt: windowEnd },
      },
      include: { plan: { select: { name: true } } },
    });

    for (const subscription of subscriptions) {
      await this.sendReminderIfNotAlreadySent(subscription, days);
    }
  }

  private async sendReminderIfNotAlreadySent(
    subscription: { id: string; studioId: string; currentPeriodEnd: Date; plan: { name: string } },
    daysRemaining: number,
  ): Promise<void> {
    const templateSlug = `billing_expiring_${String(daysRemaining)}`;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const alreadySent = await this.prisma.client.emailJob.findFirst({
      where: {
        studioId: subscription.studioId,
        templateSlug,
        createdAt: { gte: todayStart },
      },
    });
    if (alreadySent) {
      return;
    }

    const admin = await findStudioAdmin(this.prisma, subscription.studioId);
    if (!admin) {
      return;
    }

    const portalUrl = `${process.env.APP_URL ?? ''}/studio/fatturazione`;
    await this.transactionalEmail.send({
      to: admin.email,
      userId: admin.id,
      notificationType: 'payment',
      studioId: subscription.studioId,
      subject: `Il piano ${subscription.plan.name} scade tra ${String(daysRemaining)} giorni`,
      templateSlug,
      render: ({ studioInfo }) =>
        renderSubscriptionExpiring({
          planName: subscription.plan.name,
          daysRemaining,
          expirationDate: fmtDate(subscription.currentPeriodEnd),
          billingPortalUrl: portalUrl,
          studioInfo,
        }),
    });
    this.logger.log(`Sent expiring reminder (${String(daysRemaining)}gg) for studio ${subscription.studioId}`);
  }
}
