import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, Job } from 'bullmq';
import { EmailService, StudioSmtpOverride } from './email.service';
import { PrismaService } from '../prisma/prisma.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';

export interface EmailJobAttachment {
  filename: string;
  contentBase64: string;
  contentType?: string;
}

export interface EmailJobData {
  to: string;
  subject: string;
  html: string;
  studioId?: string;
  studioSmtp?: StudioSmtpOverride;
  templateSlug?: string;
  unsubscribeUrl?: string;
  attachments?: EmailJobAttachment[];
  entityType?: string;
  entityId?: string;
  recipientUserId?: string;
}

function parseRedisUrl(url: string): { host: string; port: number } {
  const parsed = new URL(url);
  return { host: parsed.hostname, port: parseInt(parsed.port || '6379', 10) };
}

@Injectable()
export class EmailQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(EmailQueueService.name);
  private readonly queue: Queue<EmailJobData>;
  private readonly worker: Worker<EmailJobData>;

  constructor(
    config: ConfigService,
    private readonly emailService: EmailService,
    private readonly prisma: PrismaService,
    private readonly planFeatures: PlanFeaturesService,
  ) {
    const connection = parseRedisUrl(config.get<string>('REDIS_URL') ?? 'redis://localhost:6379');

    this.queue = new Queue<EmailJobData>('email', {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 5000 },
      },
    });

    this.worker = new Worker<EmailJobData>(
      'email',
      async (job: Job<EmailJobData>) => {
        await this.processJob(job);
      },
      {
        connection,
        concurrency: 3,
        limiter: { max: 10, duration: 1000 },
      },
    );

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Email job ${job?.id ?? 'unknown'} failed: ${err.message}`);
      void this.onJobFailed(job, err);
    });

    this.worker.on('completed', (job) => {
      void this.onJobCompleted(job);
    });
  }

  async enqueue(data: EmailJobData): Promise<string | null> {
    const normalizedEmail = data.to.toLowerCase().trim();
    const suppression = await this.prisma.client.emailSuppression.findUnique({
      where: { email: normalizedEmail },
    });
    if (suppression) {
      this.logger.warn(`Skipping email to suppressed address ${normalizedEmail} (${suppression.reason})`);
      return null;
    }

    const dbJob = await this.prisma.client.emailJob.create({
      data: {
        recipientEmail: data.to,
        templateSlug: data.templateSlug ?? 'direct',
        payload: { subject: data.subject },
        status: 'queued',
        studioId: data.studioId,
        entityType: data.entityType,
        entityId: data.entityId,
        recipientUserId: data.recipientUserId,
      },
    });

    const job = await this.queue.add('send', data, {
      jobId: dbJob.id,
    });

    return job.id ?? dbJob.id;
  }

  async retryJob(jobId: string): Promise<void> {
    await this.prisma.client.emailJob.update({
      where: { id: jobId },
      data: { status: 'queued', lastError: null },
    });

    const dbJob = await this.prisma.client.emailJob.findUnique({ where: { id: jobId } });
    if (!dbJob || !dbJob.payload) {
      return;
    }

    const payload = dbJob.payload as Record<string, unknown>;
    await this.queue.add(
      'send',
      {
        to: dbJob.recipientEmail,
        subject: typeof payload.subject === 'string' ? payload.subject : '',
        html: typeof payload.html === 'string' ? payload.html : '',
        studioId: dbJob.studioId ?? undefined,
        templateSlug: dbJob.templateSlug,
      },
      { jobId: dbJob.id },
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
  }

  private async processJob(job: Job<EmailJobData>): Promise<void> {
    await this.prisma.client.emailJob
      .update({
        where: { id: job.id },
        data: { status: 'processing', attempts: { increment: 1 } },
      })
      .catch(() => {});

    const attachments = job.data.attachments?.map((a) => ({
      filename: a.filename,
      content: Buffer.from(a.contentBase64, 'base64'),
      contentType: a.contentType,
    }));

    const studioSmtp = await this.resolveStudioSmtp(job.data.studioId);

    await this.emailService.send(
      {
        to: job.data.to,
        subject: job.data.subject,
        html: job.data.html,
        unsubscribeUrl: job.data.unsubscribeUrl,
        attachments,
      },
      studioSmtp,
    );
  }

  private async resolveStudioSmtp(studioId?: string): Promise<StudioSmtpOverride | undefined> {
    if (!studioId) {
      return undefined;
    }
    const allowed = await this.planFeatures.hasModule(studioId, 'moduleSmtpCustom');
    if (!allowed) {
      return undefined;
    }
    const config = await this.prisma.client.smtpConfig.findUnique({ where: { studioId } });
    if (!config?.smtpHost || !config.smtpPort || !config.smtpPassword) {
      return undefined;
    }
    return {
      smtpHost: config.smtpHost,
      smtpPort: config.smtpPort,
      smtpUser: config.smtpUser ?? undefined,
      smtpPassword: config.smtpPassword,
      senderEmail: config.senderEmail ?? undefined,
      senderName: config.senderName ?? undefined,
      useTls: config.useTls,
    };
  }

  private async onJobCompleted(job: Job<EmailJobData> | undefined): Promise<void> {
    if (!job?.id) {
      return;
    }
    await this.prisma.client.emailJob
      .update({
        where: { id: job.id },
        data: { status: 'sent', sentAt: new Date() },
      })
      .catch(() => {});
  }

  private async onJobFailed(job: Job<EmailJobData> | undefined, err: Error): Promise<void> {
    if (!job?.id) {
      return;
    }
    const isDeadLetter = job.attemptsMade >= (job.opts.attempts ?? 3);
    await this.prisma.client.emailJob
      .update({
        where: { id: job.id },
        data: {
          status: isDeadLetter ? 'dead' : 'failed',
          lastError: err.message,
          attempts: job.attemptsMade,
        },
      })
      .catch(() => {});
  }
}
