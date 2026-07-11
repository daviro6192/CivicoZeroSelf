import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import {
  ConsentType,
  CookieConsentDto,
  PaginatedQueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import {
  renderGdprConsentRevoked,
  renderGdprExportRequested,
  renderGdprDeletionRequested,
} from '../email/templates/render';

const EXPORT_COOLDOWN_DAYS = 30;
const GRACE_PERIOD_DAYS = 30;

function fmtDate(d: Date): string {
  return d.toLocaleDateString('it-IT');
}

@Injectable()
export class GdprService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
  ) {}

  private async findUserEmail(userId: string): Promise<string | null> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    return user?.email ?? null;
  }

  async recordConsent(
    userId: string,
    dto: { consentType: ConsentType; granted: boolean; policyVersion: string },
    ip: string,
    userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.prisma.client.consentRecord.create({
      data: {
        userId,
        consentType: dto.consentType,
        granted: dto.granted,
        policyVersion: dto.policyVersion,
        ipAddress: ip,
        userAgent: userAgent,
      },
    }) as unknown as Promise<Record<string, unknown>>;
  }

  async getConsents(userId: string): Promise<Record<string, unknown>[]> {
    return this.prisma.client.consentRecord.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    }) as unknown as Promise<Record<string, unknown>[]>;
  }

  async revokeConsent(userId: string, consentType: ConsentType): Promise<Record<string, unknown>> {
    const existing = await this.prisma.client.consentRecord.findFirst({
      where: { userId, consentType, granted: true },
      orderBy: { createdAt: 'desc' },
    });
    if (!existing) {
      throw new NotFoundException('CONSENT_NOT_FOUND');
    }

    const created = (await this.prisma.client.consentRecord.create({
      data: {
        userId,
        consentType,
        granted: false,
        policyVersion: existing.policyVersion,
        ipAddress: existing.ipAddress,
        userAgent: existing.userAgent,
      },
    })) as unknown as Record<string, unknown>;

    const email = await this.findUserEmail(userId);
    if (email) {
      const html = await renderGdprConsentRevoked({ consentType, revokedAt: fmtDate(new Date()) });
      await this.emailQueue.enqueue({
        to: email,
        subject: 'Conferma revoca consenso',
        html,
        templateSlug: 'gdpr_consent_revoked',
      });
    }
    return created;
  }

  async setCookieConsent(dto: CookieConsentDto, ip: string, userAgent: string): Promise<{ accepted: boolean }> {
    const categories = ['analytics', 'functional', 'marketing'] as const;
    for (const category of categories) {
      if (dto[category]) {
        await this.prisma.client.consentRecord.create({
          data: {
            userId: '00000000-0000-0000-0000-000000000000',
            consentType: 'analytics',
            granted: true,
            policyVersion: '1.0',
            ipAddress: ip,
            userAgent,
          },
        });
      }
    }
    return { accepted: true };
  }

  async requestExport(userId: string): Promise<Record<string, unknown>> {
    const recent = await this.prisma.client.dataExportRequest.findFirst({
      where: {
        userId,
        requestedAt: {
          gte: new Date(Date.now() - EXPORT_COOLDOWN_DAYS * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { requestedAt: 'desc' },
    });

    if (recent) {
      throw new ConflictException('EXPORT_ALREADY_REQUESTED');
    }

    const now = new Date();
    const created = (await this.prisma.client.dataExportRequest.create({
      data: { userId },
    })) as unknown as Record<string, unknown>;

    const email = await this.findUserEmail(userId);
    if (email) {
      const deadline = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      const html = await renderGdprExportRequested({
        requestedAt: fmtDate(now),
        responseDeadline: fmtDate(deadline),
      });
      await this.emailQueue.enqueue({
        to: email,
        subject: 'Conferma richiesta esportazione dati',
        html,
        templateSlug: 'gdpr_export_requested',
      });
    }
    return created;
  }

  async requestDeletion(userId: string): Promise<Record<string, unknown>> {
    const pending = await this.prisma.client.deletionRequest.findFirst({
      where: { userId, completedAt: null },
    });

    if (pending) {
      throw new ConflictException('DELETION_ALREADY_REQUESTED');
    }

    const graceEndsAt = new Date(Date.now() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000);

    const created = (await this.prisma.client.deletionRequest.create({
      data: { userId, graceEndsAt },
    })) as unknown as Record<string, unknown>;

    const email = await this.findUserEmail(userId);
    if (email) {
      const cancelUrl = `${process.env.APP_URL ?? ''}/account/cancellazione/annulla?id=${String(created.id)}`;
      const html = await renderGdprDeletionRequested({
        requestedAt: fmtDate(new Date()),
        graceEndsAt: fmtDate(graceEndsAt),
        cancelUrl,
      });
      await this.emailQueue.enqueue({
        to: email,
        subject: 'Conferma richiesta cancellazione account',
        html,
        templateSlug: 'gdpr_deletion_requested',
      });
    }
    return created;
  }

  async cancelDeletion(userId: string, requestId: string): Promise<{ cancelled: boolean }> {
    const request = await this.prisma.client.deletionRequest.findUnique({
      where: { id: requestId },
    });

    if (!request || request.userId !== userId) {
      throw new NotFoundException('DELETION_REQUEST_NOT_FOUND');
    }

    if (request.completedAt) {
      throw new BadRequestException('DELETION_ALREADY_COMPLETED');
    }

    if (request.graceEndsAt && request.graceEndsAt < new Date()) {
      throw new BadRequestException('GRACE_PERIOD_EXPIRED');
    }

    await this.prisma.client.deletionRequest.delete({ where: { id: requestId } });
    return { cancelled: true };
  }

  async getMyRequests(userId: string): Promise<{
    exports: Record<string, unknown>[];
    deletions: Record<string, unknown>[];
  }> {
    const [exports, deletions] = await Promise.all([
      this.prisma.client.dataExportRequest.findMany({
        where: { userId },
        orderBy: { requestedAt: 'desc' },
      }),
      this.prisma.client.deletionRequest.findMany({
        where: { userId },
        orderBy: { requestedAt: 'desc' },
      }),
    ]);

    return {
      exports: exports as unknown as Record<string, unknown>[],
      deletions: deletions as unknown as Record<string, unknown>[],
    };
  }

  async logAccess(params: {
    userId: string;
    action: string;
    resource: string;
    details?: Record<string, unknown> | null;
    ip?: string | null;
  }): Promise<void> {
    await this.prisma.client.dataAccessLog.create({
      data: {
        userId: params.userId,
        action: params.action as 'read' | 'write' | 'delete' | 'export' | 'business_action',
        resource: params.resource,
        details: params.details ?? undefined,
        ip: params.ip ?? null,
      },
    });
  }

  async getAccessLogs(
    userId: string,
    query: PaginatedQueryDto,
  ): Promise<PaginatedResponseDto<Record<string, unknown>>> {
    const where = { userId };

    const [logs, total] = await Promise.all([
      this.prisma.client.dataAccessLog.findMany({
        where,
        ...paginateQuery(query),
      }),
      this.prisma.client.dataAccessLog.count({ where }),
    ]);

    return {
      data: logs as unknown as Record<string, unknown>[],
      meta: buildPaginationMeta(total, query),
    };
  }
}
