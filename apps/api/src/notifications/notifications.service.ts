import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ListNotificationsQueryDto,
  paginateQuery,
  buildPaginationMeta,
  NOTIFICATION_TYPES,
  NotificationType,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

interface CreateNotificationData {
  type: string;
  title: string;
  body: string;
  link?: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, data: CreateNotificationData): Promise<Record<string, unknown> | null> {
    const nt = data.type as (typeof NOTIFICATION_TYPES)[number];
    const pref = await this.prisma.client.notificationPreference.findUnique({
      where: { userId_notificationType: { userId, notificationType: nt } },
    });

    if (pref && !pref.channelApp) {
      return null;
    }

    const notification = await this.prisma.client.notification.create({
      data: {
        title: data.title,
        body: data.body,
        type: nt,
        link: data.link,
        userId,
      },
    });

    return notification as unknown as Record<string, unknown>;
  }

  async list(
    userId: string,
    query: ListNotificationsQueryDto,
  ): Promise<{ data: Record<string, unknown>[]; meta: Record<string, unknown> }> {
    const where = this.buildListWhere(userId, query);

    const [items, total] = await Promise.all([
      this.prisma.client.notification.findMany({ where, ...paginateQuery(query), orderBy: { date: 'desc' } }),
      this.prisma.client.notification.count({ where }),
    ]);

    return {
      data: items as unknown as Record<string, unknown>[],
      meta: buildPaginationMeta(total, query) as unknown as Record<string, unknown>,
    };
  }

  async markRead(userId: string, notificationId: string): Promise<Record<string, unknown>> {
    const notification = await this.prisma.client.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification || notification.userId !== userId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    const updated = await this.prisma.client.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });

    return updated as unknown as Record<string, unknown>;
  }

  async markAllRead(userId: string): Promise<{ count: number }> {
    const result = await this.prisma.client.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });

    return { count: result.count };
  }

  async getUnreadCount(userId: string): Promise<{ count: number }> {
    const count = await this.prisma.client.notification.count({
      where: { userId, read: false },
    });

    return { count };
  }

  async unsubscribeEmail(userId: string, notificationType: NotificationType): Promise<void> {
    await this.prisma.client.notificationPreference.upsert({
      where: { userId_notificationType: { userId, notificationType } },
      create: {
        userId,
        notificationType,
        channelApp: true,
        channelEmail: false,
        channelSms: false,
      },
      update: { channelEmail: false },
    });
  }

  async getPreferences(userId: string): Promise<Record<string, unknown>[]> {
    const existing = await this.prisma.client.notificationPreference.findMany({
      where: { userId },
    });

    if (existing.length === 0) {
      return this.createDefaultPreferences(userId);
    }

    return existing as unknown as Record<string, unknown>[];
  }

  async updatePreferences(
    userId: string,
    prefs: Array<{ notificationType: string; channelApp: boolean; channelEmail: boolean; channelSms: boolean }>,
  ): Promise<Record<string, unknown>[]> {
    const validTypes = new Set<string>(NOTIFICATION_TYPES);
    for (const pref of prefs) {
      if (!validTypes.has(pref.notificationType)) {
        continue;
      }
      const nt = pref.notificationType as (typeof NOTIFICATION_TYPES)[number];
      await this.prisma.client.notificationPreference.upsert({
        where: {
          userId_notificationType: { userId, notificationType: nt },
        },
        create: {
          userId,
          notificationType: nt,
          channelApp: pref.channelApp,
          channelEmail: pref.channelEmail,
          channelSms: pref.channelSms,
        },
        update: {
          channelApp: pref.channelApp,
          channelEmail: pref.channelEmail,
          channelSms: pref.channelSms,
        },
      });
    }

    return this.getPreferences(userId);
  }

  private buildListWhere(userId: string, query: ListNotificationsQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { userId };
    if (query.type) {
      where.type = query.type;
    }
    if (query.unreadOnly) {
      where.read = false;
    }
    return where;
  }

  private async createDefaultPreferences(userId: string): Promise<Record<string, unknown>[]> {
    const defaults = NOTIFICATION_TYPES.map((type) => ({
      userId,
      notificationType: type,
      channelApp: true,
      channelEmail: true,
      channelSms: false,
    }));

    await this.prisma.client.notificationPreference.createMany({ data: defaults });

    const created = await this.prisma.client.notificationPreference.findMany({
      where: { userId },
    });

    return created as unknown as Record<string, unknown>[];
  }
}
