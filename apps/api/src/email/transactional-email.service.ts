import { Injectable } from '@nestjs/common';
import { NotificationType } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from './email-queue.service';
import { UnsubscribeTokenService } from '../notifications/unsubscribe-token.service';
import { loadStudioFooterInfo } from './studio-info.helper';
import { StudioFooterInfo } from './templates/studio-footer';

export interface TransactionalEmailRenderContext {
  studioInfo?: StudioFooterInfo;
  unsubscribeUrl: string;
}

export interface TransactionalEmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface TransactionalEmailOpts {
  to: string;
  userId: string | null;
  notificationType: NotificationType;
  studioId?: string | null;
  subject: string;
  templateSlug: string;
  render: (ctx: TransactionalEmailRenderContext) => Promise<string>;
  attachments?: TransactionalEmailAttachment[];
  entityType?: string;
  entityId?: string;
}

@Injectable()
export class TransactionalEmailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    private readonly unsubscribeTokens: UnsubscribeTokenService,
  ) {}

  async send(opts: TransactionalEmailOpts): Promise<string | null> {
    if (opts.userId) {
      const isOptedIn = await this.isChannelEmailEnabled(opts.userId, opts.notificationType);
      if (!isOptedIn) {
        return null;
      }
    }

    const studioInfo = await loadStudioFooterInfo(this.prisma, opts.studioId);
    const unsubscribeUrl = opts.userId ? this.unsubscribeTokens.buildUrl(opts.userId, opts.notificationType) : '';
    const html = await opts.render({ studioInfo, unsubscribeUrl });

    const attachments = opts.attachments?.map((a) => ({
      filename: a.filename,
      contentBase64: a.content.toString('base64'),
      contentType: a.contentType,
    }));

    return this.emailQueue.enqueue({
      to: opts.to,
      subject: opts.subject,
      html,
      studioId: opts.studioId ?? undefined,
      templateSlug: opts.templateSlug,
      unsubscribeUrl: unsubscribeUrl || undefined,
      attachments,
      entityType: opts.entityType,
      entityId: opts.entityId,
      recipientUserId: opts.userId ?? undefined,
    });
  }

  private async isChannelEmailEnabled(userId: string, notificationType: NotificationType): Promise<boolean> {
    const pref = await this.prisma.client.notificationPreference.findUnique({
      where: { userId_notificationType: { userId, notificationType } },
    });
    if (!pref) {
      return true;
    }
    return pref.channelEmail;
  }
}
