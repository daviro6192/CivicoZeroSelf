import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import {
  renderWelcomePlan,
  renderPaymentReceipt,
  renderPaymentFailed,
  renderSubscriptionCanceled,
  renderPlanChanged,
  renderPaymentMethodRemoved,
  renderTrialEnding,
  renderSimpleNotification,
} from '../email/templates/render';

export async function findStudioAdmin(
  prisma: PrismaService,
  studioId: string,
): Promise<{ id: string; email: string } | null> {
  return prisma.client.user.findFirst({
    where: { studioId, role: 'admin', isActive: true },
    select: { id: true, email: true },
  });
}

export function fmtEuro(cents: number, currency: string): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat('it-IT', { style: 'currency', currency: currency.toUpperCase() }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export function fmtDate(d: Date): string {
  return d.toLocaleDateString('it-IT');
}

export async function sendWelcomePlanEmail(
  transactionalEmail: TransactionalEmailService,
  admin: { id: string; email: string },
  studioId: string,
  planName: string,
): Promise<void> {
  const dashboardUrl = `${process.env.APP_URL ?? ''}/studio/fatturazione`;
  await transactionalEmail.send({
    to: admin.email,
    userId: admin.id,
    notificationType: 'payment',
    studioId,
    subject: `Piano ${planName} attivato`,
    templateSlug: 'billing_welcome_plan',
    render: ({ studioInfo }) => renderWelcomePlan({ planName, dashboardUrl, studioInfo }),
  });
}

export async function sendPaymentReceiptEmail(
  transactionalEmail: TransactionalEmailService,
  admin: { id: string; email: string },
  studioId: string,
  opts: { planName: string; amountLabel: string; paidAt: string; invoiceId: string },
): Promise<void> {
  await transactionalEmail.send({
    to: admin.email,
    userId: admin.id,
    notificationType: 'payment',
    studioId,
    subject: `Ricevuta pagamento ${opts.planName}`,
    templateSlug: 'billing_payment_receipt',
    render: ({ studioInfo }) => renderPaymentReceipt({ ...opts, studioInfo }),
  });
}

export async function sendPaymentFailedEmail(
  transactionalEmail: TransactionalEmailService,
  admin: { id: string; email: string },
  studioId: string,
  opts: { planName: string; amountLabel: string; graceEndDate: string },
): Promise<void> {
  const billingPortalUrl = `${process.env.APP_URL ?? ''}/studio/fatturazione`;
  await transactionalEmail.send({
    to: admin.email,
    userId: admin.id,
    notificationType: 'payment',
    studioId,
    subject: `Pagamento fallito - piano ${opts.planName}`,
    templateSlug: 'billing_payment_failed',
    render: ({ studioInfo }) => renderPaymentFailed({ ...opts, billingPortalUrl, studioInfo }),
  });
}

export async function sendSubscriptionCanceledEmail(
  transactionalEmail: TransactionalEmailService,
  admin: { id: string; email: string },
  studioId: string,
  opts: { planName: string; accessUntilDate?: string },
): Promise<void> {
  await transactionalEmail.send({
    to: admin.email,
    userId: admin.id,
    notificationType: 'payment',
    studioId,
    subject: `Abbonamento ${opts.planName} cancellato`,
    templateSlug: 'billing_subscription_canceled',
    render: ({ studioInfo }) => renderSubscriptionCanceled({ ...opts, studioInfo }),
  });
}

export async function sendPlanChangedEmail(
  transactionalEmail: TransactionalEmailService,
  admin: { id: string; email: string },
  studioId: string,
  opts: { previousPlanName: string; newPlanName: string; effectiveDate: string },
): Promise<void> {
  await transactionalEmail.send({
    to: admin.email,
    userId: admin.id,
    notificationType: 'payment',
    studioId,
    subject: `Piano aggiornato a ${opts.newPlanName}`,
    templateSlug: 'billing_plan_changed',
    render: ({ studioInfo }) => renderPlanChanged({ ...opts, studioInfo }),
  });
}

export async function sendPaymentMethodRemovedEmail(
  transactionalEmail: TransactionalEmailService,
  admin: { id: string; email: string },
  studioId: string,
  opts: { brand?: string; last4?: string },
): Promise<void> {
  const billingPortalUrl = `${process.env.APP_URL ?? ''}/studio/fatturazione`;
  await transactionalEmail.send({
    to: admin.email,
    userId: admin.id,
    notificationType: 'payment',
    studioId,
    subject: 'Metodo di pagamento rimosso',
    templateSlug: 'billing_payment_method_removed',
    render: ({ studioInfo }) => renderPaymentMethodRemoved({ ...opts, billingPortalUrl, studioInfo }),
  });
}

export async function sendStorageDowngradeWarningIfNeeded(
  prisma: PrismaService,
  transactionalEmail: TransactionalEmailService,
  studioId: string,
  newMaxStorageMb: number,
): Promise<void> {
  const aggregate = (await prisma.client.document.aggregate({
    where: { building: { studioId } },
    _sum: { size: true },
  })) as { _sum: { size: number | null } };
  const usedMb = (aggregate._sum.size ?? 0) / (1024 * 1024);
  if (usedMb <= newMaxStorageMb) {
    return;
  }
  const admin = await findStudioAdmin(prisma, studioId);
  if (!admin) {
    return;
  }
  const documentsUrl = `${process.env.APP_URL ?? ''}/studio/documenti`;
  await transactionalEmail.send({
    to: admin.email,
    userId: admin.id,
    notificationType: 'payment',
    studioId,
    subject: 'Storage sopra il limite del nuovo piano',
    templateSlug: 'billing_storage_downgrade_warning',
    render: ({ studioInfo }) =>
      renderSimpleNotification({
        title: 'Storage sopra il limite del nuovo piano',
        body: `Il piano corrente prevede ${String(newMaxStorageMb)} MB di storage. Attualmente stai utilizzando circa ${String(Math.ceil(usedMb))} MB. Per evitare problemi nei prossimi caricamenti elimina i documenti non più necessari oppure passa a un piano superiore. I documenti già caricati restano accessibili.`,
        actionUrl: documentsUrl,
        actionLabel: 'Gestisci i documenti',
        studioInfo,
      }),
  });
}

export async function sendTrialEndingEmail(
  transactionalEmail: TransactionalEmailService,
  admin: { id: string; email: string },
  studioId: string,
  opts: { planName: string; trialEndDate: string },
): Promise<void> {
  const billingPortalUrl = `${process.env.APP_URL ?? ''}/studio/fatturazione`;
  await transactionalEmail.send({
    to: admin.email,
    userId: admin.id,
    notificationType: 'payment',
    studioId,
    subject: `Periodo di prova in scadenza - piano ${opts.planName}`,
    templateSlug: 'billing_trial_ending',
    render: ({ studioInfo }) => renderTrialEnding({ ...opts, billingPortalUrl, studioInfo }),
  });
}
