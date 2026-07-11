import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications.service';

jest.mock('@civicozero/shared', () => ({
  paginateQuery: jest.fn((q: any) => ({
    skip: ((q.page ?? 1) - 1) * (q.limit ?? 20),
    take: q.limit ?? 20,
    orderBy: { createdAt: 'desc' },
  })),
  buildPaginationMeta: jest.fn((total: number, q: any) => ({
    page: q.page ?? 1,
    limit: q.limit ?? 20,
    total,
    totalPages: Math.ceil(total / (q.limit ?? 20)),
  })),
  NOTIFICATION_TYPES: [
    'ticket',
    'rate',
    'assembly',
    'document',
    'payment',
    'delinquency',
    'communication',
    'maintenance',
  ],
}));

const USER_ID = 'u1';
const NOTIF_ID = 'n1';

const mockNotification = {
  id: NOTIF_ID,
  title: 'Nuova rata in scadenza',
  body: 'La rata Q1 2026 di 450,00 EUR scade il 31/03/2026',
  type: 'rate',
  read: false,
  link: '/studio/finance/rates/abc-123',
  date: new Date('2026-03-15'),
  userId: USER_ID,
  createdAt: new Date('2026-03-15'),
};

const mockPreference = {
  id: 'pref1',
  userId: USER_ID,
  notificationType: 'rate',
  channelApp: true,
  channelEmail: true,
  channelSms: false,
};

function createMocks() {
  return {
    prisma: {
      client: {
        notification: {
          create: jest.fn(() => Promise.resolve(mockNotification)),
          findMany: jest.fn(() => Promise.resolve([mockNotification])),
          findUnique: jest.fn(() => Promise.resolve(mockNotification)),
          update: jest.fn((args: any) => Promise.resolve({ ...mockNotification, ...args.data })),
          updateMany: jest.fn(() => Promise.resolve({ count: 3 })),
          count: jest.fn(() => Promise.resolve(5)),
        },
        notificationPreference: {
          findMany: jest.fn(() => Promise.resolve([mockPreference])),
          findUnique: jest.fn(() => Promise.resolve(mockPreference)),
          upsert: jest.fn((args: any) => Promise.resolve({ ...mockPreference, ...args.update })),
          createMany: jest.fn(() => Promise.resolve({ count: 8 })),
        },
      },
    },
  };
}

describe('NotificationsService', () => {
  let service: NotificationsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new NotificationsService(mocks.prisma as never);
  });

  describe('create', () => {
    const data = {
      title: 'Nuova rata in scadenza',
      body: 'La rata Q1 2026 di 450,00 EUR scade il 31/03/2026',
      type: 'rate' as const,
      link: '/studio/finance/rates/abc-123',
    };

    it('creates a notification', async () => {
      const result = await service.create(USER_ID, data);
      expect(result).toBeDefined();
      expect(mocks.prisma.client.notification.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: data.title,
            body: data.body,
            type: data.type,
            userId: USER_ID,
          }),
        }),
      );
    });

    it('skips creation when user preference has channelApp disabled', async () => {
      (mocks.prisma.client.notificationPreference.findUnique as jest.Mock).mockResolvedValue({
        ...mockPreference,
        channelApp: false,
      });
      const result = await service.create(USER_ID, data);
      expect(result).toBeNull();
      expect(mocks.prisma.client.notification.create).not.toHaveBeenCalled();
    });

    it('creates notification when no preference exists (defaults to enabled)', async () => {
      (mocks.prisma.client.notificationPreference.findUnique as jest.Mock).mockResolvedValue(null);
      const result = await service.create(USER_ID, data);
      expect(result).toBeDefined();
      expect(mocks.prisma.client.notification.create).toHaveBeenCalled();
    });
  });

  describe('list', () => {
    it('returns paginated notifications for user', async () => {
      const result = await service.list(USER_ID, {});
      expect(result.data).toHaveLength(1);
      expect(mocks.prisma.client.notification.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: USER_ID }),
        }),
      );
    });

    it('applies type filter', async () => {
      await service.list(USER_ID, { type: 'rate' });
      expect(mocks.prisma.client.notification.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: USER_ID, type: 'rate' }),
        }),
      );
    });

    it('applies unreadOnly filter', async () => {
      await service.list(USER_ID, { unreadOnly: true });
      expect(mocks.prisma.client.notification.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: USER_ID, read: false }),
        }),
      );
    });
  });

  describe('markRead', () => {
    it('marks a notification as read', async () => {
      const result = await service.markRead(USER_ID, NOTIF_ID);
      expect(result.read).toBe(true);
      expect(mocks.prisma.client.notification.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: NOTIF_ID },
          data: { read: true },
        }),
      );
    });

    it('throws when notification not found', async () => {
      (mocks.prisma.client.notification.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.markRead(USER_ID, 'missing')).rejects.toThrow(NotFoundException);
    });

    it('throws when notification belongs to different user', async () => {
      await expect(service.markRead(NOTIF_ID, 'other-user')).rejects.toThrow(NotFoundException);
    });
  });

  describe('markAllRead', () => {
    it('updates all unread notifications for user', async () => {
      await service.markAllRead(USER_ID);
      expect(mocks.prisma.client.notification.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: USER_ID, read: false },
          data: { read: true },
        }),
      );
    });
  });

  describe('getUnreadCount', () => {
    it('returns unread count for user', async () => {
      const result = await service.getUnreadCount(USER_ID);
      expect(result).toEqual({ count: 5 });
      expect(mocks.prisma.client.notification.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: USER_ID, read: false },
        }),
      );
    });
  });

  describe('getPreferences', () => {
    it('returns preferences for user', async () => {
      const result = await service.getPreferences(USER_ID);
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({ notificationType: 'rate', channelApp: true });
    });

    it('creates defaults when no preferences exist', async () => {
      (mocks.prisma.client.notificationPreference.findMany as jest.Mock).mockResolvedValue([]);
      const result = await service.getPreferences(USER_ID);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('updatePreferences', () => {
    it('upserts each preference', async () => {
      const prefs = [
        { notificationType: 'rate' as const, channelApp: false, channelEmail: true, channelSms: false },
        { notificationType: 'ticket' as const, channelApp: true, channelEmail: false, channelSms: false },
      ];
      await service.updatePreferences(USER_ID, prefs);
      expect(mocks.prisma.client.notificationPreference.upsert).toHaveBeenCalledTimes(2);
      expect(mocks.prisma.client.notificationPreference.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId_notificationType: { userId: USER_ID, notificationType: 'rate' },
          }),
          update: expect.objectContaining({ channelApp: false }),
          create: expect.objectContaining({ userId: USER_ID, notificationType: 'rate' }),
        }),
      );
    });
  });
});
