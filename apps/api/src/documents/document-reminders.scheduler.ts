import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { notifySecurityDocExpiry } from './document-reminders.notifications';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  const day = d.getDate();
  // anchor to the 1st before shifting so a longer source day never overflows into the next month
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDayOfTarget = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDayOfTarget));
  return d;
}

@Injectable()
export class DocumentRemindersScheduler {
  private readonly logger = new Logger(DocumentRemindersScheduler.name);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly notifications: NotificationsService,
  ) {}

  @Cron(process.env.SECURITY_DOC_EXPIRY_CRON || '0 8 * * *')
  async sendExpiryReminders(): Promise<void> {
    const enabled = this.config.get<string>('SECURITY_DOC_EXPIRY_CRON_ENABLED') ?? 'true';
    if (enabled === 'false') {
      return;
    }
    await this.advanceRecurringDocuments();
    await this.sendDueReminders();
  }

  // Sends a reminder once the advance window is reached, deduped via lastReminderSentAt.
  private async sendDueReminders(): Promise<void> {
    const today = startOfToday();
    const docs = await this.prisma.client.document.findMany({
      where: { category: 'sicurezza', buildingId: { not: null }, expirationDate: { not: null, gte: today } },
      select: { id: true, expirationDate: true, reminderAdvanceDays: true, lastReminderSentAt: true },
    });
    for (const doc of docs) {
      if (!doc.expirationDate) {
        continue;
      }
      const threshold = new Date(doc.expirationDate.getTime() - (doc.reminderAdvanceDays ?? 0) * MS_PER_DAY);
      const alreadySent = doc.lastReminderSentAt !== null && doc.lastReminderSentAt.getTime() >= threshold.getTime();
      if (today.getTime() < threshold.getTime() || alreadySent) {
        continue;
      }
      try {
        await notifySecurityDocExpiry({
          prisma: this.prisma,
          transactionalEmail: this.transactionalEmail,
          notifications: this.notifications,
          documentId: doc.id,
        });
        await this.prisma.client.document.update({ where: { id: doc.id }, data: { lastReminderSentAt: new Date() } });
      } catch (err) {
        this.logger.error(`Failed to send security document expiry reminder for document ${doc.id}`, err);
      }
    }
  }

  // After expiry, rolls the date forward by the recurrence interval and rearms the reminder.
  private async advanceRecurringDocuments(): Promise<void> {
    const today = startOfToday();
    const expired = await this.prisma.client.document.findMany({
      where: { category: 'sicurezza', recurrenceMonths: { not: null }, expirationDate: { not: null, lt: today } },
      select: { id: true, expirationDate: true, recurrenceMonths: true },
    });
    for (const doc of expired) {
      if (!doc.expirationDate || !doc.recurrenceMonths) {
        continue;
      }
      let next = doc.expirationDate;
      while (next.getTime() < today.getTime()) {
        next = addMonths(next, doc.recurrenceMonths);
      }
      await this.prisma.client.document.update({
        where: { id: doc.id },
        data: { expirationDate: next, lastReminderSentAt: null },
      });
    }
  }
}
