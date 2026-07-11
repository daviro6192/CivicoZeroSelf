import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderSimpleNotification } from '../email/templates/render';
import { loadStudioFooterInfo } from '../email/studio-info.helper';

export interface NotifyMaintenanceAssignedArgs {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  maintenanceId: string;
  supplierId: string;
  studioId: string;
  maintenanceTitle: string;
  buildingName?: string;
}

export async function notifyMaintenanceAssigned(args: NotifyMaintenanceAssignedArgs): Promise<void> {
  const supplier = await args.prisma.client.supplier.findUnique({
    where: { id: args.supplierId },
    select: { email: true, company: true, contact: true },
  });
  if (!supplier?.email) {
    return;
  }

  const studioInfo = await loadStudioFooterInfo(args.prisma, args.studioId);
  const portalUrl = `${process.env.APP_URL ?? ''}/fornitore/lavori`;
  const buildingClause = args.buildingName ? ` presso ${args.buildingName}` : '';
  const html = await renderSimpleNotification({
    title: `Nuovo lavoro assegnato: ${args.maintenanceTitle}`,
    body: `Gentile ${supplier.contact || supplier.company}, ti è stato assegnato un nuovo lavoro di manutenzione "${args.maintenanceTitle}"${buildingClause}. Accedi al portale fornitore per vedere i dettagli e confermare la presa in carico.`,
    actionUrl: portalUrl,
    actionLabel: 'Vedi il lavoro',
    studioInfo,
  });
  await args.emailQueue.enqueue({
    to: supplier.email,
    subject: `Nuovo lavoro assegnato: ${args.maintenanceTitle}`,
    html,
    studioId: args.studioId,
    templateSlug: 'maintenance_assigned',
  });
}

export interface NotifyMaintenanceCompletedArgs {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  maintenanceId: string;
  buildingId: string;
  maintenanceTitle: string;
  studioId: string;
}

export async function notifyMaintenanceCompleted(args: NotifyMaintenanceCompletedArgs): Promise<void> {
  const admin = await args.prisma.client.user.findFirst({
    where: { studioId: args.studioId, role: 'admin', isActive: true },
    select: { email: true },
  });
  if (!admin?.email) {
    return;
  }

  const studioInfo = await loadStudioFooterInfo(args.prisma, args.studioId);
  const building = await args.prisma.client.building.findUnique({
    where: { id: args.buildingId },
    select: { name: true },
  });
  const portalUrl = `${process.env.APP_URL ?? ''}/studio/manutenzioni/${args.maintenanceId}`;
  const html = await renderSimpleNotification({
    title: `Lavoro completato: ${args.maintenanceTitle}`,
    body: `Il lavoro di manutenzione "${args.maintenanceTitle}"${building ? ` presso ${building.name}` : ''} è stato segnato come completato. Verifica i dettagli e chiudi la pratica dal pannello manutenzioni.`,
    actionUrl: portalUrl,
    actionLabel: 'Vedi la manutenzione',
    studioInfo,
  });
  await args.emailQueue.enqueue({
    to: admin.email,
    subject: `Lavoro completato: ${args.maintenanceTitle}`,
    html,
    studioId: args.studioId,
    templateSlug: 'maintenance_completed',
  });
}

export interface NotifyCondominiMaintenanceArgs {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  maintenanceId: string;
  buildingId: string;
  maintenanceTitle: string;
  studioId: string;
  scheduledDate?: Date | null;
}

async function loadCondominiEmails(prisma: PrismaService, buildingId: string): Promise<string[]> {
  const condomini = await prisma.client.condomino.findMany({
    where: { buildingId, isActive: true },
    select: { user: { select: { email: true, isActive: true } } },
  });
  return condomini.map((c) => c.user.email).filter((e): e is string => Boolean(e));
}

async function broadcastToCondomini(
  args: NotifyCondominiMaintenanceArgs,
  subject: string,
  body: string,
  templateSlug: string,
): Promise<void> {
  const emails = await loadCondominiEmails(args.prisma, args.buildingId);
  if (emails.length === 0) {
    return;
  }
  const studioInfo = await loadStudioFooterInfo(args.prisma, args.studioId);
  const html = await renderSimpleNotification({ title: subject, body, studioInfo });
  for (const to of emails) {
    await args.emailQueue.enqueue({ to, subject, html, studioId: args.studioId, templateSlug });
  }
}

export async function notifyCondominiMaintenanceScheduled(args: NotifyCondominiMaintenanceArgs): Promise<void> {
  const dateLabel = args.scheduledDate ? args.scheduledDate.toLocaleDateString('it-IT') : 'da definire';
  await broadcastToCondomini(
    args,
    `Manutenzione programmata: ${args.maintenanceTitle}`,
    `È stata programmata una manutenzione "${args.maintenanceTitle}" prevista per il ${dateLabel}. Riceverai un nuovo aggiornamento quando il lavoro inizia.`,
    'maintenance_scheduled_condomini',
  );
}

export async function notifyCondominiMaintenanceStarted(args: NotifyCondominiMaintenanceArgs): Promise<void> {
  await broadcastToCondomini(
    args,
    `Manutenzione iniziata: ${args.maintenanceTitle}`,
    `Il lavoro di manutenzione "${args.maintenanceTitle}" è iniziato in queste ore. Ti aggiorneremo a lavoro completato.`,
    'maintenance_started_condomini',
  );
}

export async function notifyCondominiMaintenanceCompleted(args: NotifyCondominiMaintenanceArgs): Promise<void> {
  await broadcastToCondomini(
    args,
    `Manutenzione completata: ${args.maintenanceTitle}`,
    `Il lavoro di manutenzione "${args.maintenanceTitle}" è stato completato. Per qualsiasi segnalazione successiva contatta l'amministratore.`,
    'maintenance_completed_condomini',
  );
}
