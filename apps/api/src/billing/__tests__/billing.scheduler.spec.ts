jest.mock('../../email/templates/render', () => ({
  renderSubscriptionExpiring: jest.fn(() => Promise.resolve('<html>expiring</html>')),
}));

import { BillingScheduler } from '../billing.scheduler';

const DAY_MS = 24 * 60 * 60 * 1000;

function makeSubscription(daysOut: number): Record<string, unknown> {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  end.setTime(end.getTime() + daysOut * DAY_MS);
  return {
    id: 'sub-1',
    studioId: 'st1',
    currentPeriodEnd: end,
    plan: { name: 'Pro' },
  };
}

function createMocks() {
  return {
    prisma: {
      client: {
        subscription: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
        emailJob: {
          findFirst: jest.fn(() => Promise.resolve(null)),
        },
        user: {
          findFirst: jest.fn(() => Promise.resolve({ id: 'admin-1', email: 'admin@studio.it' })),
        },
      },
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('BillingScheduler', () => {
  it('sends reminders for each configured window (30/7/1 gg)', async () => {
    const mocks = createMocks();
    (mocks.prisma.client.subscription.findMany as jest.Mock)
      .mockResolvedValueOnce([makeSubscription(30)])
      .mockResolvedValueOnce([makeSubscription(7)])
      .mockResolvedValueOnce([makeSubscription(1)]);

    const scheduler = new BillingScheduler(mocks.prisma as never, mocks.transactionalEmail as never);
    await scheduler.sendExpiringReminders();

    expect(mocks.transactionalEmail.send).toHaveBeenCalledTimes(3);
    const slugs = (mocks.transactionalEmail.send as jest.Mock).mock.calls.map((c) => c[0].templateSlug);
    expect(slugs).toEqual(['billing_expiring_30', 'billing_expiring_7', 'billing_expiring_1']);
  });

  it('skips reminder if already sent today', async () => {
    const mocks = createMocks();
    (mocks.prisma.client.subscription.findMany as jest.Mock)
      .mockResolvedValueOnce([makeSubscription(30)])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    (mocks.prisma.client.emailJob.findFirst as jest.Mock).mockResolvedValue({ id: 'job-prev' });

    const scheduler = new BillingScheduler(mocks.prisma as never, mocks.transactionalEmail as never);
    await scheduler.sendExpiringReminders();

    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });

  it('skips when no admin is found for the studio', async () => {
    const mocks = createMocks();
    (mocks.prisma.client.subscription.findMany as jest.Mock)
      .mockResolvedValueOnce([makeSubscription(30)])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    (mocks.prisma.client.user.findFirst as jest.Mock).mockResolvedValue(null);

    const scheduler = new BillingScheduler(mocks.prisma as never, mocks.transactionalEmail as never);
    await scheduler.sendExpiringReminders();

    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });
});
