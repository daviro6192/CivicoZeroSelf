import { PrismaService } from '../prisma/prisma.service';

export interface CheckoutSessionParsed {
  studioId: string;
  subscriptionId: string;
  priceId: string | null;
}

export interface SubscriptionUpdateDates {
  periodStart: Date;
  periodEnd: Date;
  cancelAt: Date | null;
  canceledAt: Date | null;
}

export function parseCheckoutSession(session: Record<string, unknown>): CheckoutSessionParsed | null {
  const metadata = session.metadata as Record<string, string> | undefined;
  const studioId = metadata?.studioId;
  const subscriptionId = typeof session.subscription === 'string' ? session.subscription : null;
  if (!studioId || !subscriptionId) {
    return null;
  }
  const lineItems = session.line_items as { data?: Array<{ price?: { id: string } }> } | undefined;
  const priceId = lineItems?.data?.[0]?.price?.id ?? null;
  return { studioId, subscriptionId, priceId };
}

export function extractDates(sub: Record<string, unknown>): SubscriptionUpdateDates {
  const periodStartSec = sub.current_period_start as number;
  const periodEndSec = sub.current_period_end as number;
  const cancelAt = sub.cancel_at as number | null;
  const canceledAt = sub.canceled_at as number | null;
  return {
    periodStart: new Date(periodStartSec * 1000),
    periodEnd: new Date(periodEndSec * 1000),
    cancelAt: cancelAt ? new Date(cancelAt * 1000) : null,
    canceledAt: canceledAt ? new Date(canceledAt * 1000) : null,
  };
}

export function extractPriceId(sub: Record<string, unknown>): string | null {
  const items = sub.items as { data?: Array<{ price?: { id: string } }> } | undefined;
  return items?.data?.[0]?.price?.id ?? null;
}

export function extractInvoiceSubscriptionId(invoice: Record<string, unknown>): string | null {
  if (typeof invoice.subscription === 'string') {
    return invoice.subscription;
  }
  const parent = invoice.parent as { subscription_details?: { subscription?: unknown } } | undefined;
  const fromParent = parent?.subscription_details?.subscription;
  return typeof fromParent === 'string' ? fromParent : null;
}

export async function resolveStripePlanChange(
  prisma: PrismaService,
  sub: Record<string, unknown>,
  currentPlanId: string,
): Promise<{ id: string; name: string } | null> {
  const newPriceId = extractPriceId(sub);
  if (!newPriceId) {
    return null;
  }
  const newPlan = await prisma.client.plan.findFirst({ where: { stripePriceId: newPriceId } });
  if (!newPlan || newPlan.id === currentPlanId) {
    return null;
  }
  return newPlan;
}
