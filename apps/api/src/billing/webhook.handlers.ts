import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { StripeService } from './stripe.service';
import {
  findStudioAdmin,
  fmtEuro,
  fmtDate,
  sendWelcomePlanEmail,
  sendPaymentReceiptEmail,
  sendPaymentFailedEmail,
  sendSubscriptionCanceledEmail,
  sendPlanChangedEmail,
  sendStorageDowngradeWarningIfNeeded,
} from './webhook.emails';
import {
  parseCheckoutSession,
  extractDates,
  extractPriceId,
  extractInvoiceSubscriptionId,
  resolveStripePlanChange,
} from './webhook.parsers';

const GRACE_PERIOD_DAYS = 7;
const logger = new Logger('WebhookHandlers');

export interface CheckoutCompletedDeps {
  prisma: PrismaService;
  stripeService: StripeService;
  transactionalEmail: TransactionalEmailService;
  planFeatures: PlanFeaturesService;
}

export async function handleCheckoutCompleted(
  deps: CheckoutCompletedDeps,
  session: Record<string, unknown>,
): Promise<void> {
  const { prisma, stripeService, transactionalEmail, planFeatures } = deps;
  const parsed = parseCheckoutSession(session);
  if (!parsed) {
    logger.warn('checkout.session.completed missing studioId or subscriptionId');
    return;
  }

  const existing = await prisma.client.subscription.findFirst({
    where: { stripeSubscriptionId: parsed.subscriptionId },
  });
  if (existing) {
    return;
  }

  let priceId = parsed.priceId;
  if (!priceId) {
    const stripeSub = await stripeService.getSubscription(parsed.subscriptionId);
    priceId = extractPriceId(stripeSub);
  }
  const plan = priceId ? await prisma.client.plan.findFirst({ where: { stripePriceId: priceId } }) : null;
  if (!plan) {
    logger.warn(`No plan found for priceId=${String(priceId)}`);
    return;
  }

  const now = new Date();
  const periodEnd = new Date(now);
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  await prisma.client.$transaction([
    prisma.client.subscription.create({
      data: {
        studioId: parsed.studioId,
        planId: plan.id,
        status: 'active',
        stripeSubscriptionId: parsed.subscriptionId,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
    }),
    prisma.client.studio.update({ where: { id: parsed.studioId }, data: { planId: plan.id } }),
  ]);
  await planFeatures.invalidate(parsed.studioId);

  const admin = await findStudioAdmin(prisma, parsed.studioId);
  if (admin) {
    await sendWelcomePlanEmail(transactionalEmail, admin, parsed.studioId, plan.name);
  }
}

export async function handleInvoicePaid(
  prisma: PrismaService,
  transactionalEmail: TransactionalEmailService,
  invoice: Record<string, unknown>,
): Promise<void> {
  const subscriptionId = extractInvoiceSubscriptionId(invoice);
  if (!subscriptionId) {
    return;
  }

  const subscription = await prisma.client.subscription.findFirst({
    where: { stripeSubscriptionId: subscriptionId },
    include: { plan: { select: { name: true } } },
  });
  if (!subscription) {
    return;
  }

  const existingPayment = await prisma.client.payment.findFirst({
    where: { stripeInvoiceId: invoice.id as string },
  });
  if (existingPayment) {
    return;
  }

  const amountPaid = invoice.amount_paid as number;
  const currency = invoice.currency as string;
  const paidAt = new Date();

  await prisma.client.$transaction([
    prisma.client.payment.create({
      data: {
        subscriptionId: subscription.id,
        amount: amountPaid,
        currency,
        status: 'paid',
        stripeInvoiceId: invoice.id as string,
        paidAt,
      },
    }),
    prisma.client.subscription.update({
      where: { id: subscription.id },
      data: { status: 'active', inGracePeriod: false },
    }),
  ]);

  const admin = await findStudioAdmin(prisma, subscription.studioId);
  if (admin) {
    await sendPaymentReceiptEmail(transactionalEmail, admin, subscription.studioId, {
      planName: subscription.plan.name,
      amountLabel: fmtEuro(amountPaid, currency),
      paidAt: fmtDate(paidAt),
      invoiceId: invoice.id as string,
    });
  }
}

export async function handleInvoiceFailed(
  prisma: PrismaService,
  transactionalEmail: TransactionalEmailService,
  invoice: Record<string, unknown>,
): Promise<void> {
  const subscriptionId = extractInvoiceSubscriptionId(invoice);
  if (!subscriptionId) {
    return;
  }

  const subscription = await prisma.client.subscription.findFirst({
    where: { stripeSubscriptionId: subscriptionId },
    include: { plan: { select: { name: true } } },
  });
  if (!subscription) {
    return;
  }

  const graceEnd = new Date();
  graceEnd.setDate(graceEnd.getDate() + GRACE_PERIOD_DAYS);

  const amountDue = invoice.amount_due as number;
  const currency = invoice.currency as string;

  await prisma.client.$transaction([
    prisma.client.payment.create({
      data: {
        subscriptionId: subscription.id,
        amount: amountDue,
        currency,
        status: 'failed',
        stripeInvoiceId: invoice.id as string,
      },
    }),
    prisma.client.subscription.update({
      where: { id: subscription.id },
      data: { status: 'past_due', inGracePeriod: true, cancelAt: graceEnd },
    }),
  ]);

  const admin = await findStudioAdmin(prisma, subscription.studioId);
  if (admin) {
    await sendPaymentFailedEmail(transactionalEmail, admin, subscription.studioId, {
      planName: subscription.plan.name,
      amountLabel: fmtEuro(amountDue, currency),
      graceEndDate: fmtDate(graceEnd),
    });
  }
}

export async function handleSubscriptionUpdated(
  prisma: PrismaService,
  transactionalEmail: TransactionalEmailService,
  planFeatures: PlanFeaturesService,
  sub: Record<string, unknown>,
): Promise<void> {
  const subscription = await prisma.client.subscription.findFirst({
    where: { stripeSubscriptionId: sub.id as string },
    include: { plan: { select: { id: true, name: true } } },
  });
  if (!subscription) {
    return;
  }

  const dates = extractDates(sub);
  const newPlan = await resolveStripePlanChange(prisma, sub, subscription.planId);

  await prisma.client.subscription.update({
    where: { id: subscription.id },
    data: {
      currentPeriodStart: dates.periodStart,
      currentPeriodEnd: dates.periodEnd,
      cancelAt: dates.cancelAt,
      canceledAt: dates.canceledAt,
      ...(newPlan ? { planId: newPlan.id } : {}),
    },
  });

  if (!newPlan) {
    return;
  }

  await prisma.client.studio.update({ where: { id: subscription.studioId }, data: { planId: newPlan.id } });
  await planFeatures.invalidate(subscription.studioId);

  const admin = await findStudioAdmin(prisma, subscription.studioId);
  if (admin) {
    await sendPlanChangedEmail(transactionalEmail, admin, subscription.studioId, {
      previousPlanName: subscription.plan.name,
      newPlanName: newPlan.name,
      effectiveDate: fmtDate(dates.periodStart),
    });
  }

  const newPlanFull = await prisma.client.plan.findUnique({
    where: { id: newPlan.id },
    select: { maxStorageMb: true },
  });
  if (newPlanFull) {
    await sendStorageDowngradeWarningIfNeeded(
      prisma,
      transactionalEmail,
      subscription.studioId,
      newPlanFull.maxStorageMb,
    );
  }
}

export async function handleSubscriptionDeleted(
  prisma: PrismaService,
  transactionalEmail: TransactionalEmailService,
  planFeatures: PlanFeaturesService,
  sub: Record<string, unknown>,
): Promise<void> {
  const subscription = await prisma.client.subscription.findFirst({
    where: { stripeSubscriptionId: sub.id as string },
    include: { plan: { select: { name: true } } },
  });
  if (!subscription) {
    return;
  }

  const defaultPlan = await prisma.client.plan.findFirst({ where: { isDefault: true } });

  await prisma.client.$transaction([
    prisma.client.subscription.update({
      where: { id: subscription.id },
      data: { status: 'canceled', canceledAt: new Date(), inGracePeriod: false },
    }),
    ...(defaultPlan
      ? [prisma.client.studio.update({ where: { id: subscription.studioId }, data: { planId: defaultPlan.id } })]
      : []),
  ]);
  if (defaultPlan) {
    await planFeatures.invalidate(subscription.studioId);
  }

  const admin = await findStudioAdmin(prisma, subscription.studioId);
  if (admin) {
    await sendSubscriptionCanceledEmail(transactionalEmail, admin, subscription.studioId, {
      planName: subscription.plan.name,
      accessUntilDate: fmtDate(subscription.currentPeriodEnd),
    });
  }
}
