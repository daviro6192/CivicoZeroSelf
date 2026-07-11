import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderSimpleNotification } from '../email/templates/render';

interface NotifyParams {
  buildingId: string;
  buildingName: string;
  requestId: string;
  applicantName: string;
}

@Injectable()
export class BuildingAccessRequestsNotifier {
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly transactionalEmail: TransactionalEmailService,
    config: ConfigService,
  ) {
    this.appUrl = config.getOrThrow<string>('APP_URL');
  }

  async notifyAdmins(params: NotifyParams): Promise<void> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: params.buildingId },
      select: { studioId: true },
    });
    if (!building) {
      return;
    }
    const recipients = await this.prisma.client.user.findMany({
      where: { studioId: building.studioId, role: { in: ['admin', 'staff'] }, isActive: true },
      select: { id: true, email: true },
    });
    const link = `/studio/immobili/${params.buildingId}/richieste-accesso`;
    const subject = `Nuova richiesta accesso: ${params.applicantName}`;
    const body = `${params.applicantName} ha richiesto l'accesso al condominio "${params.buildingName}". Apri il pannello per approvarla o rifiutarla.`;
    for (const user of recipients) {
      await this.deliver(user, building.studioId, { subject, body, link });
    }
  }

  private async deliver(
    user: { id: string; email: string },
    studioId: string,
    payload: { subject: string; body: string; link: string },
  ): Promise<void> {
    await this.notifications.create(user.id, {
      type: 'building_access_request',
      title: payload.subject,
      body: payload.body,
      link: payload.link,
    });
    const url = `${this.appUrl}${payload.link}`;
    await this.transactionalEmail.send({
      to: user.email,
      userId: user.id,
      notificationType: 'building_access_request',
      studioId,
      subject: payload.subject,
      templateSlug: 'building_access_request',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderSimpleNotification({
          title: payload.subject,
          body: payload.body,
          actionUrl: url,
          actionLabel: 'Apri richieste',
          unsubscribeUrl,
          studioInfo,
        }),
    });
  }
}
