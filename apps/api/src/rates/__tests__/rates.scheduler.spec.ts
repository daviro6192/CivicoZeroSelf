jest.mock('../rates.notifications', () => ({
  notifyRateDueSoon: jest.fn(() => Promise.resolve('job-1')),
}));

import { RatesScheduler } from '../rates.scheduler';
import { notifyRateDueSoon } from '../rates.notifications';

function makeRate(id: string, studioId: string): Record<string, unknown> {
  return { id, building: { studioId } };
}

function createMocks() {
  return {
    config: {
      get: jest.fn(() => 'true'),
    },
    prisma: {
      client: {
        rate: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
      },
    },
    transactionalEmail: {},
    planFeatures: {
      hasModule: jest.fn(() => Promise.resolve(true)),
    },
  };
}

describe('RatesScheduler', () => {
  let scheduler: RatesScheduler;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    (notifyRateDueSoon as jest.Mock).mockClear();
    scheduler = new RatesScheduler(
      mocks.config as any,
      mocks.prisma as any,
      mocks.transactionalEmail as any,
      mocks.planFeatures as any,
    );
  });

  describe('sendDueSoonReminders', () => {
    it('sends reminder for each due rate when studio has moduleFinance', async () => {
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([
        makeRate('r1', 'st1'),
        makeRate('r2', 'st2'),
      ]);

      await scheduler.sendDueSoonReminders();

      expect(notifyRateDueSoon).toHaveBeenCalledTimes(2);
      expect(notifyRateDueSoon).toHaveBeenCalledWith(expect.objectContaining({ rateId: 'r1', daysToDue: 7 }));
    });

    it('skips rates of studios without moduleFinance', async () => {
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([
        makeRate('r1', 'st1'),
        makeRate('r2', 'st2'),
      ]);
      (mocks.planFeatures.hasModule as jest.Mock).mockImplementation((studioId: string) =>
        Promise.resolve(studioId === 'st1'),
      );

      await scheduler.sendDueSoonReminders();

      expect(notifyRateDueSoon).toHaveBeenCalledTimes(1);
      expect(notifyRateDueSoon).toHaveBeenCalledWith(expect.objectContaining({ rateId: 'r1' }));
    });

    it('caches plan check per studio across multiple rates of same studio', async () => {
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([
        makeRate('r1', 'st1'),
        makeRate('r2', 'st1'),
        makeRate('r3', 'st1'),
      ]);

      await scheduler.sendDueSoonReminders();

      expect(mocks.planFeatures.hasModule).toHaveBeenCalledTimes(1);
      expect(notifyRateDueSoon).toHaveBeenCalledTimes(3);
    });

    it('continues with next rate when one fails', async () => {
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([
        makeRate('r1', 'st1'),
        makeRate('r2', 'st1'),
      ]);
      (notifyRateDueSoon as jest.Mock).mockRejectedValueOnce(new Error('boom'));

      await scheduler.sendDueSoonReminders();

      expect(notifyRateDueSoon).toHaveBeenCalledTimes(2);
    });

    it('skips execution when disabled via config', async () => {
      (mocks.config.get as jest.Mock).mockReturnValue('false');

      await scheduler.sendDueSoonReminders();

      expect(mocks.prisma.client.rate.findMany).not.toHaveBeenCalled();
      expect(notifyRateDueSoon).not.toHaveBeenCalled();
    });

    it('queries rates in the 7-day window with unpaid statuses', async () => {
      await scheduler.sendDueSoonReminders();
      expect(mocks.prisma.client.rate.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ['unpaid', 'partially_paid', 'due_soon'] },
          }),
        }),
      );
    });
  });
});
