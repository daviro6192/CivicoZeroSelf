import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import {
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
  ListEmailJobsQueryDto,
  paginateQuery,
  buildPaginationMeta,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { EmailService } from '../email/email.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';

@Injectable()
export class StudioEmailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    private readonly emailService: EmailService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  // ---- SMTP Test ----

  async testSmtpConnection(studioId: string): Promise<{ success: boolean; error?: string }> {
    const config = await this.prisma.client.smtpConfig.findUnique({ where: { studioId } });
    if (!config || !config.smtpHost) {
      throw new BadRequestException('SMTP not configured');
    }

    try {
      await this.emailService.testConnection({
        smtpHost: config.smtpHost,
        smtpPort: config.smtpPort ?? 587,
        smtpUser: config.smtpUser ?? undefined,
        smtpPassword: config.smtpPassword ?? undefined,
        senderEmail: config.senderEmail ?? undefined,
        senderName: config.senderName ?? undefined,
        useTls: config.useTls,
      });
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  // ---- Email Templates ----

  async listTemplates(studioId: string): Promise<Record<string, unknown>[]> {
    return this.prisma.client.emailTemplate.findMany({
      where: { studioId },
      orderBy: { slug: 'asc' },
    }) as unknown as Promise<Record<string, unknown>[]>;
  }

  async getTemplate(studioId: string, slug: string): Promise<Record<string, unknown>> {
    const template = await this.prisma.client.emailTemplate.findUnique({
      where: { studioId_slug: { studioId, slug } },
    });
    if (!template) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return template as unknown as Record<string, unknown>;
  }

  async createTemplate(studioId: string, dto: CreateEmailTemplateDto): Promise<Record<string, unknown>> {
    const existing = await this.prisma.client.emailTemplate.findUnique({
      where: { studioId_slug: { studioId, slug: dto.slug } },
    });
    if (existing) {
      throw new ConflictException('DUPLICATE_ENTRY');
    }

    const templateCount = await this.prisma.client.emailTemplate.count({ where: { studioId } });
    await this.planFeatures.assertLimit(studioId, 'maxTemplates', templateCount);

    return this.prisma.client.emailTemplate.create({
      data: { slug: dto.slug, subject: dto.subject, body: dto.body, variables: dto.variables ?? [], studioId },
    }) as unknown as Promise<Record<string, unknown>>;
  }

  async updateTemplate(studioId: string, slug: string, dto: UpdateEmailTemplateDto): Promise<Record<string, unknown>> {
    const template = await this.prisma.client.emailTemplate.findUnique({
      where: { studioId_slug: { studioId, slug } },
    });
    if (!template) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    return this.prisma.client.emailTemplate.update({
      where: { studioId_slug: { studioId, slug } },
      data: { subject: dto.subject, body: dto.body, variables: dto.variables },
    }) as unknown as Promise<Record<string, unknown>>;
  }

  async deleteTemplate(studioId: string, slug: string): Promise<void> {
    const template = await this.prisma.client.emailTemplate.findUnique({
      where: { studioId_slug: { studioId, slug } },
    });
    if (!template) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    await this.prisma.client.emailTemplate.delete({
      where: { studioId_slug: { studioId, slug } },
    });
  }

  async testTemplate(studioId: string, slug: string, recipientEmail: string): Promise<{ message: string }> {
    const template = await this.prisma.client.emailTemplate.findUnique({
      where: { studioId_slug: { studioId, slug } },
    });
    if (!template) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    await this.emailQueue.enqueue({
      to: recipientEmail,
      subject: `[TEST] ${template.subject}`,
      html: template.body,
      studioId,
      templateSlug: slug,
    });

    return { message: 'Test email queued' };
  }

  // ---- Email Jobs ----

  async listEmailJobs(
    studioId: string,
    query: ListEmailJobsQueryDto,
  ): Promise<PaginatedResponseDto<Record<string, unknown>>> {
    const where: Record<string, unknown> = { studioId };
    if (query.status) {
      where.status = query.status;
    }
    if (query.templateSlug) {
      where.templateSlug = query.templateSlug;
    }
    if (query.from || query.to) {
      const createdAt: Record<string, Date> = {};
      if (query.from) {
        createdAt.gte = new Date(query.from);
      }
      if (query.to) {
        createdAt.lte = new Date(query.to);
      }
      where.createdAt = createdAt;
    }

    const [jobs, total] = await Promise.all([
      this.prisma.client.emailJob.findMany({ where, ...paginateQuery(query) }),
      this.prisma.client.emailJob.count({ where }),
    ]);

    return {
      data: jobs as unknown as Record<string, unknown>[],
      meta: buildPaginationMeta(total, query),
    };
  }

  async getEmailJob(studioId: string, jobId: string): Promise<Record<string, unknown>> {
    const job = await this.prisma.client.emailJob.findUnique({ where: { id: jobId } });
    if (!job || job.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return job as unknown as Record<string, unknown>;
  }

  async retryEmailJob(studioId: string, jobId: string): Promise<{ message: string }> {
    const job = await this.prisma.client.emailJob.findUnique({ where: { id: jobId } });
    if (!job || job.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (job.status !== 'failed' && job.status !== 'dead') {
      throw new BadRequestException('Only failed or dead jobs can be retried');
    }

    await this.emailQueue.retryJob(jobId);
    return { message: 'Job requeued' };
  }

  async getEmailQueueStats(studioId: string): Promise<Record<string, number>> {
    const counts = await this.prisma.client.emailJob.groupBy({
      by: ['status'],
      where: { studioId },
      _count: true,
    });

    const stats: Record<string, number> = { queued: 0, processing: 0, sent: 0, failed: 0, dead: 0 };
    for (const row of counts) {
      if (row.status in stats) {
        stats[row.status] = row._count;
      }
    }
    return stats;
  }
}
