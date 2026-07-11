import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { TokenService } from '../auth/token.service';
import { SessionService } from '../auth/session.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderSimpleNotification } from '../email/templates/render';
import { loadStudioFooterInfo } from '../email/studio-info.helper';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/types';

@Injectable()
export class AdminImpersonateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
    private readonly emailQueue: EmailQueueService,
  ) {}

  async impersonateStudio(
    superuserId: string,
    targetStudioId: string,
    ip: string,
    userAgent: string,
  ): Promise<{ accessToken: string; refreshToken: string; targetUserEmail: string }> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: targetStudioId },
      select: { id: true, name: true },
    });
    if (!studio) {
      throw new NotFoundException('STUDIO_NOT_FOUND');
    }

    const targetAdmin = await this.prisma.client.user.findFirst({
      where: { studioId: targetStudioId, role: 'admin', isActive: true },
      select: { id: true, email: true, role: true },
    });
    if (!targetAdmin) {
      throw new NotFoundException('STUDIO_HAS_NO_ACTIVE_ADMIN');
    }

    const superuser = await this.prisma.client.user.findUnique({
      where: { id: superuserId },
      select: { id: true, email: true, firstName: true, lastName: true, role: true },
    });
    if (!superuser || superuser.role !== 'superuser') {
      throw new ForbiddenException('IMPERSONATE_FORBIDDEN');
    }

    const sessionId = await this.sessionService.createSession(targetAdmin.id, ip, userAgent);
    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      sub: targetAdmin.id,
      email: targetAdmin.email,
      role: targetAdmin.role,
      studioId: targetStudioId,
      sessionId,
      impersonatedBy: superuserId,
    };
    await this.tokenService.storeSessionData(sessionId, payload);
    const tokens = await this.tokenService.generateTokenPair(payload);

    const superuserLabel = `${superuser.firstName} ${superuser.lastName}`.trim() || superuser.email;
    await this.prisma.client.adminActivityLog.create({
      data: {
        studioId: targetStudioId,
        actorId: superuserId,
        actorLabel: superuserLabel,
        action: 'IMPERSONATE_START',
        target: studio.name,
        type: 'warning',
        metadata: { targetUserId: targetAdmin.id, targetUserEmail: targetAdmin.email, ip },
      },
    });

    await this.notifyTarget({
      targetEmail: targetAdmin.email,
      studioId: targetStudioId,
      studioName: studio.name,
      superuserLabel,
      superuserEmail: superuser.email,
      ip,
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      targetUserEmail: targetAdmin.email,
    };
  }

  private async notifyTarget(args: {
    targetEmail: string;
    studioId: string;
    studioName: string;
    superuserLabel: string;
    superuserEmail: string;
    ip: string;
  }): Promise<void> {
    const studioInfo = await loadStudioFooterInfo(this.prisma, args.studioId);
    const startedAt = new Date().toLocaleString('it-IT');
    const supportUrl = `${process.env.APP_URL ?? ''}/studio/impostazioni-studio`;
    const html = await renderSimpleNotification({
      title: 'Accesso assistenza attivato sul tuo account',
      body: `Il supporto CivicoZero (${args.superuserLabel}, ${args.superuserEmail}) ha avviato un accesso di assistenza al tuo studio "${args.studioName}" il ${startedAt} (IP ${args.ip || 'sconosciuto'}). Tutte le azioni durante l accesso vengono tracciate. Se non hai richiesto assistenza, contatta subito supporto@civicozero.app e cambia la password.`,
      actionUrl: supportUrl,
      actionLabel: 'Vai alle impostazioni',
      studioInfo,
    });
    await this.emailQueue.enqueue({
      to: args.targetEmail,
      subject: 'Accesso di assistenza al tuo account CivicoZero',
      html,
      studioId: args.studioId,
      templateSlug: 'admin_impersonate_started',
    });
  }
}
