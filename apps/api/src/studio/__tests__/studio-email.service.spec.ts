import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { StudioEmailService } from '../studio-email.service';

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
}));

function createMocks() {
  return {
    prisma: {
      client: {
        smtpConfig: {
          findUnique: jest.fn(() => Promise.resolve(null)),
        },
        emailTemplate: {
          findMany: jest.fn(() => Promise.resolve([])),
          findUnique: jest.fn(() => Promise.resolve(null)),
          count: jest.fn(() => Promise.resolve(0)),
          create: jest.fn((args: any) => Promise.resolve({ id: 'tpl1', ...args.data })),
          update: jest.fn((args: any) => Promise.resolve({ id: 'tpl1', ...args.data })),
          delete: jest.fn(() => Promise.resolve()),
        },
        emailJob: {
          findMany: jest.fn(() => Promise.resolve([])),
          findUnique: jest.fn(() => Promise.resolve(null)),
          count: jest.fn(() => Promise.resolve(0)),
          groupBy: jest.fn(() => Promise.resolve([])),
        },
      },
    },
    emailQueue: { enqueue: jest.fn(() => Promise.resolve('job-1')), retryJob: jest.fn() },
    emailService: { testConnection: jest.fn(() => Promise.resolve(true)) },
  };
}

describe('StudioEmailService', () => {
  let service: StudioEmailService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new StudioEmailService(
      mocks.prisma as any,
      mocks.emailQueue as any,
      mocks.emailService as any,
      {
        assertLimit: jest.fn(() => Promise.resolve()),
      } as any,
    );
  });

  describe('testSmtpConnection', () => {
    it('returns success when connection works', async () => {
      (mocks.prisma.client.smtpConfig.findUnique as jest.Mock).mockResolvedValue({
        smtpHost: 'smtp.test.com',
        smtpPort: 587,
        useTls: true,
      });
      const result = await service.testSmtpConnection('st1');
      expect(result).toEqual({ success: true });
    });

    it('throws BadRequestException when SMTP not configured', async () => {
      await expect(service.testSmtpConnection('st1')).rejects.toThrow(BadRequestException);
    });

    it('returns error when connection fails', async () => {
      (mocks.prisma.client.smtpConfig.findUnique as jest.Mock).mockResolvedValue({
        smtpHost: 'smtp.test.com',
        smtpPort: 587,
        useTls: true,
      });
      mocks.emailService.testConnection.mockRejectedValue(new Error('Connection refused'));
      const result = await service.testSmtpConnection('st1');
      expect(result).toEqual({ success: false, error: 'Connection refused' });
    });
  });

  describe('listTemplates', () => {
    it('returns templates for studio', async () => {
      const templates = [{ id: 'tpl1', slug: 'welcome' }];
      (mocks.prisma.client.emailTemplate.findMany as jest.Mock).mockResolvedValue(templates);
      const result = await service.listTemplates('st1');
      expect(result).toEqual(templates);
    });
  });

  describe('createTemplate', () => {
    it('creates a new template', async () => {
      const result = await service.createTemplate('st1', {
        slug: 'welcome',
        subject: 'Welcome',
        body: '<p>Hi</p>',
      } as any);
      expect(result).toHaveProperty('slug', 'welcome');
    });

    it('throws ConflictException on duplicate slug', async () => {
      (mocks.prisma.client.emailTemplate.findUnique as jest.Mock).mockResolvedValue({ id: 'existing' });
      await expect(service.createTemplate('st1', { slug: 'welcome', subject: 'S', body: 'B' } as any)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('deleteTemplate', () => {
    it('deletes template when found', async () => {
      (mocks.prisma.client.emailTemplate.findUnique as jest.Mock).mockResolvedValue({ id: 'tpl1' });
      await service.deleteTemplate('st1', 'welcome');
      expect(mocks.prisma.client.emailTemplate.delete).toHaveBeenCalled();
    });

    it('throws NotFoundException when not found', async () => {
      await expect(service.deleteTemplate('st1', 'nope')).rejects.toThrow(NotFoundException);
    });
  });

  describe('listEmailJobs', () => {
    it('returns paginated jobs with filters', async () => {
      (mocks.prisma.client.emailJob.findMany as jest.Mock).mockResolvedValue([]);
      (mocks.prisma.client.emailJob.count as jest.Mock).mockResolvedValue(0);
      await service.listEmailJobs('st1', { status: 'failed', page: 1, limit: 20 } as any);
      expect(mocks.prisma.client.emailJob.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ status: 'failed' }) }),
      );
    });
  });

  describe('retryEmailJob', () => {
    it('retries a failed job', async () => {
      (mocks.prisma.client.emailJob.findUnique as jest.Mock).mockResolvedValue({
        id: 'j1',
        studioId: 'st1',
        status: 'failed',
      });
      const result = await service.retryEmailJob('st1', 'j1');
      expect(result).toEqual({ message: 'Job requeued' });
    });

    it('throws BadRequestException for non-failed jobs', async () => {
      (mocks.prisma.client.emailJob.findUnique as jest.Mock).mockResolvedValue({
        id: 'j1',
        studioId: 'st1',
        status: 'sent',
      });
      await expect(service.retryEmailJob('st1', 'j1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getEmailQueueStats', () => {
    it('returns aggregated stats', async () => {
      (mocks.prisma.client.emailJob.groupBy as jest.Mock).mockResolvedValue([
        { status: 'sent', _count: 10 },
        { status: 'failed', _count: 2 },
      ]);
      const result = await service.getEmailQueueStats('st1');
      expect(result).toEqual({ queued: 0, processing: 0, sent: 10, failed: 2, dead: 0 });
    });
  });
});
