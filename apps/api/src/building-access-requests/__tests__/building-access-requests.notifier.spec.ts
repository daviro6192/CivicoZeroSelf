jest.mock('../../email/templates/render', () => ({
  renderSimpleNotification: jest.fn(() => Promise.resolve('<html>notif</html>')),
}));

import { BuildingAccessRequestsNotifier } from '../building-access-requests.notifier';

interface PrismaMock {
  client: {
    building: { findUnique: jest.Mock };
    user: { findMany: jest.Mock };
  };
}

interface NotificationsMock {
  create: jest.Mock;
}

interface EmailMock {
  send: jest.Mock;
}

interface ConfigMock {
  getOrThrow: jest.Mock;
}

function makeMocks(): {
  prisma: PrismaMock;
  notifications: NotificationsMock;
  email: EmailMock;
  config: ConfigMock;
} {
  return {
    prisma: {
      client: {
        building: { findUnique: jest.fn().mockResolvedValue({ studioId: 'studio-1' }) },
        user: {
          findMany: jest.fn().mockResolvedValue([
            { id: 'u1', email: 'admin@studio.it' },
            { id: 'u2', email: 'staff@studio.it' },
          ]),
        },
      },
    },
    notifications: { create: jest.fn().mockResolvedValue(null) },
    email: { send: jest.fn().mockResolvedValue(null) },
    config: { getOrThrow: jest.fn().mockReturnValue('https://app.example.com') },
  };
}

function build(m: ReturnType<typeof makeMocks>): BuildingAccessRequestsNotifier {
  return new BuildingAccessRequestsNotifier(
    m.prisma as unknown as never,
    m.notifications as unknown as never,
    m.email as unknown as never,
    m.config as unknown as never,
  );
}

describe('BuildingAccessRequestsNotifier', () => {
  it('notifies all admins and staff of the building studio', async () => {
    const m = makeMocks();
    const notifier = build(m);
    await notifier.notifyAdmins({
      buildingId: 'b1',
      buildingName: 'Aurora',
      requestId: 'r1',
      applicantName: 'Mario Rossi',
    });
    expect(m.prisma.client.user.findMany).toHaveBeenCalledWith({
      where: { studioId: 'studio-1', role: { in: ['admin', 'staff'] }, isActive: true },
      select: { id: true, email: true },
    });
    expect(m.notifications.create).toHaveBeenCalledTimes(2);
    expect(m.email.send).toHaveBeenCalledTimes(2);
    expect(m.notifications.create).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ type: 'building_access_request', link: '/studio/immobili/b1/richieste-accesso' }),
    );
  });

  it('skips when building does not exist', async () => {
    const m = makeMocks();
    m.prisma.client.building.findUnique.mockResolvedValue(null);
    const notifier = build(m);
    await notifier.notifyAdmins({
      buildingId: 'missing',
      buildingName: 'X',
      requestId: 'r',
      applicantName: 'a b',
    });
    expect(m.notifications.create).not.toHaveBeenCalled();
    expect(m.email.send).not.toHaveBeenCalled();
  });
});
