import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { StripeService } from './stripe.service';
import { findStudioAdmin, fmtDate, sendPaymentMethodRemovedEmail, sendTrialEndingEmail } from './webhook.emails';

export async function handleTrialWillEnd(
  prisma: PrismaService,
  transactionalEmail: TransactionalEmailService,
  sub: Record<string, unknown>,
): Promise<void> {
  const stripeSubId = typeof sub.id === 'string' ? sub.id : null;
  const trialEndSec = typeof sub.trial_end === 'number' ? sub.trial_end : null;
  if (!stripeSubId || !trialEndSec) {
    return;
  }

  const subscription = await prisma.client.subscription.findFirst({
    where: { stripeSubscriptionId: stripeSubId },
    include: { plan: { select: { name: true } } },
  });
  if (!subscription) {
    return;
  }

  const admin = await findStudioAdmin(prisma, subscription.studioId);
  if (admin) {
    await sendTrialEndingEmail(transactionalEmail, admin, subscription.studioId, {
      planName: subscription.plan.name,
      trialEndDate: fmtDate(new Date(trialEndSec * 1000)),
    });
  }
}

export async function handlePaymentMethodDetached(
  prisma: PrismaService,
  transactionalEmail: TransactionalEmailService,
  stripe: StripeService,
  paymentMethod: Record<string, unknown>,
): Promise<void> {
  const customerId = typeof paymentMethod.customer === 'string' ? paymentMethod.customer : null;
  if (!customerId) {
    return;
  }

  const stripeSubs = await stripe.listSubscriptionsByCustomer(customerId);
  const subscriptionIds = stripeSubs.map((s) => s.id as string).filter((id): id is string => Boolean(id));
  if (subscriptionIds.length === 0) {
    return;
  }

  const subscription = await prisma.client.subscription.findFirst({
    where: { stripeSubscriptionId: { in: subscriptionIds } },
  });
  if (!subscription) {
    return;
  }

  const card = paymentMethod.card as { brand?: string; last4?: string } | undefined;
  const admin = await findStudioAdmin(prisma, subscription.studioId);
  if (admin) {
    await sendPaymentMethodRemovedEmail(transactionalEmail, admin, subscription.studioId, {
      brand: card?.brand,
      last4: card?.last4,
    });
  }
}
