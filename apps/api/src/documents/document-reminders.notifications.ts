import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { renderSimpleNotification } from '../email/templates/render';

function fmtDate(d: Date): string {
  return d.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' });
}

export interface NotifySecurityDocExpiryArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  notifications: NotificationsService;
  documentId: string;
}

// Notifies every studio admin (email + in-app) that a RAS security document is about to expire.
export async function notifySecurityDocExpiry(args: NotifySecurityDocExpiryArgs): Promise<void> {
  const doc = await args.prisma.client.document.findUnique({
    where: { id: args.documentId },
    include: { building: { select: { id: true, name: true, studioId: true } } },
  });
  if (!doc || !doc.building || !doc.expirationDate) {
    return;
  }
  const admins = await args.prisma.client.user.findMany({
    where: { studioId: doc.building.studioId, role: 'admin' },
    select: { id: true, email: true },
  });
  const link = `/studio/immobili/${doc.building.id}`;
  const actionUrl = `${process.env.APP_URL ?? ''}${link}`;
  const title = `Documento di sicurezza in scadenza - ${doc.building.name}`;
  const body = `Il documento "${doc.name}" del condominio ${doc.building.name} scade il ${fmtDate(doc.expirationDate)}.`;

  for (const admin of admins) {
    await args.notifications.create(admin.id, { type: 'document', title, body, link });
    if (!admin.email) {
      continue;
    }
    await args.transactionalEmail.send({
      to: admin.email,
      userId: admin.id,
      notificationType: 'document',
      studioId: doc.building.studioId,
      subject: title,
      templateSlug: 'security_doc_expiry',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderSimpleNotification({
          title,
          body,
          actionUrl,
          actionLabel: 'Apri il registro sicurezza',
          unsubscribeUrl,
          studioInfo,
        }),
    });
  }
}
