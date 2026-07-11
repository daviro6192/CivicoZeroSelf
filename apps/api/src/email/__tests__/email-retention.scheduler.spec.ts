import { EmailRetentionScheduler } from '../email-retention.scheduler';

function createMocks(retention = '90') {
  return {
    prisma: {
      client: {
        emailJob: {
          deleteMany: jest.fn(() => Promise.resolve({ count: 3 })),
        },
      },
    },
    config: { get: jest.fn(() => retention) },
  };
}

describe('EmailRetentionScheduler', () => {
  it('deletes dead jobs older than retention window', async () => {
    const mocks = createMocks('90');
    const scheduler = new EmailRetentionScheduler(mocks.prisma as never, mocks.config as never);
    await scheduler.purgeDeadJobs();

    const call = (mocks.prisma.client.emailJob.deleteMany as jest.Mock).mock.calls[0][0];
    expect(call.where.status).toBe('dead');
    expect(call.where.createdAt.lt).toBeInstanceOf(Date);
    const cutoff = call.where.createdAt.lt as Date;
    const diffDays = Math.round((Date.now() - cutoff.getTime()) / (24 * 60 * 60 * 1000));
    expect(diffDays).toBe(90);
  });

  it('respects custom retention window from config', async () => {
    const mocks = createMocks('30');
    const scheduler = new EmailRetentionScheduler(mocks.prisma as never, mocks.config as never);
    await scheduler.purgeDeadJobs();

    const call = (mocks.prisma.client.emailJob.deleteMany as jest.Mock).mock.calls[0][0];
    const cutoff = call.where.createdAt.lt as Date;
    const diffDays = Math.round((Date.now() - cutoff.getTime()) / (24 * 60 * 60 * 1000));
    expect(diffDays).toBe(30);
  });
});
