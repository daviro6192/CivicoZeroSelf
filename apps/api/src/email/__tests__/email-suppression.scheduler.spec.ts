import { EmailSuppressionScheduler } from '../email-suppression.scheduler';

function createMocks(overrides: Record<string, string> = {}) {
  const config: Record<string, string> = {
    EMAIL_AUTO_SUPPRESSION_ENABLED: 'true',
    EMAIL_AUTO_SUPPRESSION_WINDOW_DAYS: '30',
    EMAIL_AUTO_SUPPRESSION_THRESHOLD: '5',
    ...overrides,
  };
  return {
    prisma: {
      client: {
        emailJob: {
          groupBy: jest.fn(() => Promise.resolve([])),
        },
        emailSuppression: {
          findUnique: jest.fn(() => Promise.resolve(null)),
          create: jest.fn(() => Promise.resolve({})),
        },
      },
    },
    config: {
      get: jest.fn((key: string) => config[key]),
    },
  };
}

describe('EmailSuppressionScheduler', () => {
  it('adds suppression for emails above threshold', async () => {
    const mocks = createMocks();
    (mocks.prisma.client.emailJob.groupBy as jest.Mock).mockResolvedValue([
      { recipientEmail: 'fail1@test.com', _count: { _all: 7 } },
      { recipientEmail: ' Fail2@test.com ', _count: { _all: 5 } },
      { recipientEmail: 'below@test.com', _count: { _all: 3 } },
    ]);

    const scheduler = new EmailSuppressionScheduler(mocks.prisma as never, mocks.config as never);
    await scheduler.run();

    expect(mocks.prisma.client.emailSuppression.create).toHaveBeenCalledTimes(2);
    expect(mocks.prisma.client.emailSuppression.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ email: 'fail1@test.com', reason: 'hard_failure' }) }),
    );
    expect(mocks.prisma.client.emailSuppression.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ email: 'fail2@test.com' }) }),
    );
  });

  it('skips emails already in suppression list', async () => {
    const mocks = createMocks();
    (mocks.prisma.client.emailJob.groupBy as jest.Mock).mockResolvedValue([
      { recipientEmail: 'already@test.com', _count: { _all: 10 } },
    ]);
    (mocks.prisma.client.emailSuppression.findUnique as jest.Mock).mockResolvedValue({ email: 'already@test.com' });

    const scheduler = new EmailSuppressionScheduler(mocks.prisma as never, mocks.config as never);
    await scheduler.run();

    expect(mocks.prisma.client.emailSuppression.create).not.toHaveBeenCalled();
  });

  it('does nothing when disabled via config', async () => {
    const mocks = createMocks({ EMAIL_AUTO_SUPPRESSION_ENABLED: 'false' });
    const scheduler = new EmailSuppressionScheduler(mocks.prisma as never, mocks.config as never);
    await scheduler.run();
    expect(mocks.prisma.client.emailJob.groupBy).not.toHaveBeenCalled();
  });
});
