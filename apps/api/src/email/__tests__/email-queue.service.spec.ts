jest.mock('bullmq', () => {
  const mockAdd = jest.fn(() => Promise.resolve({ id: 'job-1' }));
  const mockClose = jest.fn(() => Promise.resolve());
  return {
    Queue: jest.fn(() => ({ add: mockAdd, close: mockClose })),
    Worker: jest.fn(() => ({ on: jest.fn(), close: mockClose })),
  };
});

import { EmailQueueService } from '../email-queue.service';

function createMocks() {
  return {
    config: {
      get: jest.fn(() => 'redis://localhost:6379'),
    },
    emailService: {
      send: jest.fn(() => Promise.resolve()),
    },
    prisma: {
      client: {
        emailJob: {
          create: jest.fn(() => Promise.resolve({ id: 'db-job-1' })),
          update: jest.fn(() => Promise.resolve()),
          findUnique: jest.fn(() =>
            Promise.resolve({
              id: 'db-job-1',
              recipientEmail: 'a@b.com',
              templateSlug: 'direct',
              payload: { subject: 'Test', html: '<p>Hi</p>' },
              status: 'failed',
              studioId: 'st1',
            }),
          ),
        },
        emailSuppression: {
          findUnique: jest.fn(() => Promise.resolve(null)),
        },
      },
    },
  };
}

describe('EmailQueueService', () => {
  let service: EmailQueueService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const planFeatures = { hasModule: jest.fn(() => Promise.resolve(false)) };
    service = new EmailQueueService(
      mocks.config as any,
      mocks.emailService as any,
      mocks.prisma as any,
      planFeatures as any,
    );
  });

  it('enqueues an email job, creates DB record, and returns job id', async () => {
    const id = await service.enqueue({ to: 'a@b.com', subject: 'Test', html: '<p>Hi</p>' });
    expect(mocks.prisma.client.emailJob.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          recipientEmail: 'a@b.com',
          templateSlug: 'direct',
          status: 'queued',
        }),
      }),
    );
    expect(id).toBe('job-1');
  });

  it('enqueues with studioId when provided', async () => {
    await service.enqueue({ to: 'a@b.com', subject: 'Test', html: '<p>Hi</p>', studioId: 'st1' });
    expect(mocks.prisma.client.emailJob.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ studioId: 'st1' }),
      }),
    );
  });

  it('persists entityType, entityId and recipientUserId for tracking', async () => {
    await service.enqueue({
      to: 'a@b.com',
      subject: 'Test',
      html: '<p>Hi</p>',
      entityType: 'assembly',
      entityId: 'asm-1',
      recipientUserId: 'usr-1',
    });
    expect(mocks.prisma.client.emailJob.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          entityType: 'assembly',
          entityId: 'asm-1',
          recipientUserId: 'usr-1',
        }),
      }),
    );
  });

  it('retryJob requeues a failed job', async () => {
    await service.retryJob('db-job-1');
    expect(mocks.prisma.client.emailJob.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'db-job-1' },
        data: { status: 'queued', lastError: null },
      }),
    );
  });

  it('closes queue and worker on module destroy', async () => {
    await expect(service.onModuleDestroy()).resolves.toBeUndefined();
  });

  it('skips enqueue and returns null when email is suppressed', async () => {
    (mocks.prisma.client.emailSuppression.findUnique as jest.Mock).mockResolvedValue({
      email: 'a@b.com',
      reason: 'unsubscribe',
    });
    const id = await service.enqueue({ to: 'a@b.com', subject: 'Test', html: '<p>Hi</p>' });
    expect(id).toBeNull();
    expect(mocks.prisma.client.emailJob.create).not.toHaveBeenCalled();
  });

  it('normalizes recipient email for suppression lookup', async () => {
    await service.enqueue({ to: 'Mario.Rossi@Example.IT ', subject: 'Test', html: '<p>Hi</p>' });
    expect(mocks.prisma.client.emailSuppression.findUnique).toHaveBeenCalledWith({
      where: { email: 'mario.rossi@example.it' },
    });
  });
});
