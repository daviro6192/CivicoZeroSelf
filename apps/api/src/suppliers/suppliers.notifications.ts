import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderSimpleNotification, renderSupplierInvite } from '../email/templates/render';
import { loadStudioFooterInfo } from '../email/studio-info.helper';

export interface NotifySupplierInviteArgs {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  supplierEmail: string;
  supplierName: string;
  studioId: string;
  activationToken: string;
}

export async function notifySupplierInvite(args: NotifySupplierInviteArgs): Promise<void> {
  const studioInfo = await loadStudioFooterInfo(args.prisma, args.studioId);
  const activationUrl = `${process.env.APP_URL ?? ''}/attivazione?token=${args.activationToken}`;
  const subject = studioInfo?.name
    ? `Invito CivicoZero - ${studioInfo.name} ti ha invitato come fornitore`
    : 'Invito CivicoZero come fornitore';
  const html = await renderSupplierInvite({
    activationUrl,
    studioName: studioInfo?.name,
    contactName: args.supplierName,
    studioInfo,
  });
  await args.emailQueue.enqueue({
    to: args.supplierEmail,
    subject,
    html,
    studioId: args.studioId,
    templateSlug: 'supplier_invite',
  });
}

export interface NotifySupplierLinkRequestArgs {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  toEmail: string;
  toName: string;
  fromStudioId: string;
}

export async function notifySupplierLinkRequest(args: NotifySupplierLinkRequestArgs): Promise<void> {
  const studioInfo = await loadStudioFooterInfo(args.prisma, args.fromStudioId);
  const portalUrl = `${process.env.APP_URL ?? ''}/fornitore/richieste-collegamento`;
  const studioName = studioInfo?.name ?? 'uno studio amministratore';
  const html = await renderSimpleNotification({
    title: 'Richiesta di collegamento da uno studio',
    body: `Gentile ${args.toName}, lo studio ${studioName} ti ha chiesto di collegarti come fornitore sulla piattaforma CivicoZero. Apri il portale fornitore per accettare o rifiutare la richiesta.`,
    actionUrl: portalUrl,
    actionLabel: 'Vedi richiesta',
    studioInfo,
  });
  await args.emailQueue.enqueue({
    to: args.toEmail,
    subject: `${studioName} vuole collegarti come fornitore su CivicoZero`,
    html,
    studioId: args.fromStudioId,
    templateSlug: 'supplier_link_request',
  });
}

export interface NotifySupplierRatingsBatchArgs {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  supplierId: string;
  newCount: number;
  averageRating: number;
  totalCount: number;
  studioId: string;
}

export async function notifySupplierRatingsBatch(args: NotifySupplierRatingsBatchArgs): Promise<void> {
  const supplier = await args.prisma.client.supplier.findUnique({
    where: { id: args.supplierId },
    select: { email: true, company: true, contact: true },
  });
  if (!supplier?.email) {
    return;
  }
  const studioInfo = await loadStudioFooterInfo(args.prisma, args.studioId);
  const portalUrl = `${process.env.APP_URL ?? ''}/fornitore/profilo`;
  const ratingLabel = args.averageRating.toFixed(2);
  const newCountLabel = args.newCount === 1 ? 'una nuova valutazione' : `${args.newCount.toString()} nuove valutazioni`;
  const html = await renderSimpleNotification({
    title: 'Nuove valutazioni ricevute',
    body: `Gentile ${supplier.contact || supplier.company}, hai ricevuto ${newCountLabel}. La tua valutazione media è ora di ${ratingLabel}/5 su ${args.totalCount.toString()} voti totali. Accedi al portale fornitore per consultare il dettaglio.`,
    actionUrl: portalUrl,
    actionLabel: 'Vai al profilo fornitore',
    studioInfo,
  });
  await args.emailQueue.enqueue({
    to: supplier.email,
    subject: 'Nuove valutazioni ricevute',
    html,
    studioId: args.studioId,
    templateSlug: 'supplier_ratings_batch',
  });
}
