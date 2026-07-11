import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderTicketNotification } from '../email/templates/render';

interface TicketSummary {
  id: string;
  title: string;
  buildingId: string;
  condominoId: string;
}

const STATUS_DEDUP_WINDOW_MS = 10_000;

@Injectable()
export class TicketNotifications {
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly config: ConfigService,
  ) {
    this.appUrl = this.config.getOrThrow<string>('APP_URL');
  }

  async notifyTicketCreated(ticket: TicketSummary, studioId: string, reporterName: string): Promise<void> {
    const staff = await this.findStudioStaff(studioId);
    const payload = {
      subject: `Nuova segnalazione: ${ticket.title}`,
      body: `${reporterName} ha aperto una nuova segnalazione: "${ticket.title}".`,
      link: `/studio/ticket/${ticket.id}`,
    };
    await Promise.all(staff.map((s) => this.deliver(s, payload, studioId)));
  }

  async notifyNewMessage(
    ticket: TicketSummary,
    studioId: string,
    senderRole: string,
    senderName: string,
  ): Promise<void> {
    const subject = `Nuovo messaggio sulla segnalazione: ${ticket.title}`;
    const body = `${senderName} ha inviato un nuovo messaggio sulla segnalazione "${ticket.title}".`;
    if (senderRole === 'condomino') {
      const staff = await this.findStudioStaff(studioId);
      const payload = { subject, body, link: `/studio/ticket/${ticket.id}` };
      await Promise.all(staff.map((s) => this.deliver(s, payload, studioId)));
      return;
    }
    const condomino = await this.prisma.client.condomino.findUnique({
      where: { id: ticket.condominoId },
      select: { user: { select: { id: true, email: true } } },
    });
    if (condomino?.user) {
      await this.deliver(condomino.user, { subject, body, link: `/connect/segnalazioni/${ticket.id}` }, studioId);
    }
  }

  async notifyStatusChange(
    ticket: TicketSummary,
    studioId: string,
    newStatus: string,
    actorUserId: string,
  ): Promise<void> {
    const condomino = await this.prisma.client.condomino.findUnique({
      where: { id: ticket.condominoId },
      select: { user: { select: { id: true, email: true } } },
    });
    if (!condomino?.user || condomino.user.id === actorUserId) {
      return;
    }
    const recentMessage = await this.prisma.client.ticketMessage.findFirst({
      where: {
        ticketId: ticket.id,
        senderId: actorUserId,
        createdAt: { gte: new Date(Date.now() - STATUS_DEDUP_WINDOW_MS) },
      },
      select: { id: true },
    });
    if (recentMessage) {
      return;
    }
    const subject = `Aggiornamento segnalazione: ${ticket.title}`;
    const body = `La segnalazione "${ticket.title}" e stata aggiornata a stato "${newStatus}".`;
    await this.deliver(condomino.user, { subject, body, link: `/connect/segnalazioni/${ticket.id}` }, studioId);
  }

  async notifyAssignment(ticket: TicketSummary, studioId: string, assigneeUserId: string): Promise<void> {
    const assignee = await this.prisma.client.user.findUnique({
      where: { id: assigneeUserId },
      select: { id: true, email: true },
    });
    if (!assignee) {
      return;
    }
    const subject = `Segnalazione assegnata: ${ticket.title}`;
    const body = `Ti è stata assegnata la segnalazione "${ticket.title}". Accedi al pannello per visualizzarla e gestirla.`;
    await this.deliver(assignee, { subject, body, link: `/studio/ticket/${ticket.id}` }, studioId);
  }

  async notifySupplierAssignment(ticket: TicketSummary, studioId: string, supplierId: string): Promise<void> {
    const supplier = await this.prisma.client.supplier.findUnique({
      where: { id: supplierId },
      select: { id: true, email: true, company: true, userId: true },
    });
    if (!supplier || !supplier.email) {
      return;
    }
    const subject = `Nuova segnalazione assegnata: ${ticket.title}`;
    const body = `Gentile ${supplier.company}, ti è stata assegnata la segnalazione "${ticket.title}". Accedi al portale fornitore per visualizzarla.`;
    const link = `/fornitore/lavori`;
    if (supplier.userId) {
      await this.notifications.create(supplier.userId, {
        type: 'ticket',
        title: subject,
        body,
        link,
      });
    }
    const url = `${this.appUrl}${link}`;
    await this.transactionalEmail.send({
      to: supplier.email,
      userId: supplier.userId ?? null,
      notificationType: 'ticket',
      studioId,
      subject,
      templateSlug: 'ticket_notification',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderTicketNotification({
          title: subject,
          body,
          ticketUrl: url,
          unsubscribeUrl,
          studioInfo,
        }),
    });
  }

  private async findStudioStaff(studioId: string): Promise<{ id: string; email: string }[]> {
    return this.prisma.client.user.findMany({
      where: { studioId, role: { in: ['admin', 'staff'] }, isActive: true },
      select: { id: true, email: true },
    });
  }

  private async deliver(
    user: { id: string; email: string },
    payload: { subject: string; body: string; link: string },
    studioId: string,
  ): Promise<void> {
    await this.notifications.create(user.id, {
      type: 'ticket',
      title: payload.subject,
      body: payload.body,
      link: payload.link,
    });
    const url = `${this.appUrl}${payload.link}`;
    await this.transactionalEmail.send({
      to: user.email,
      userId: user.id,
      notificationType: 'ticket',
      studioId,
      subject: payload.subject,
      templateSlug: 'ticket_notification',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderTicketNotification({
          title: payload.subject,
          body: payload.body,
          ticketUrl: url,
          unsubscribeUrl,
          studioInfo,
        }),
    });
  }
}
