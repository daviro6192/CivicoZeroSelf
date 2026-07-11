import {
  parseCheckoutSession,
  extractDates,
  extractInvoiceSubscriptionId,
  resolveStripePlanChange,
} from '../webhook.parsers';

describe('webhook.parsers', () => {
  describe('parseCheckoutSession', () => {
    it('returns parsed payload when metadata, subscription and price are present', () => {
      const session = {
        metadata: { studioId: 'st1' },
        subscription: 'stripe_sub_1',
        line_items: { data: [{ price: { id: 'price_1' } }] },
      };
      expect(parseCheckoutSession(session)).toEqual({
        studioId: 'st1',
        subscriptionId: 'stripe_sub_1',
        priceId: 'price_1',
      });
    });

    it('returns null when studioId is missing', () => {
      expect(parseCheckoutSession({ subscription: 'stripe_sub_1' })).toBeNull();
    });

    it('returns null when subscription is missing or non-string', () => {
      expect(parseCheckoutSession({ metadata: { studioId: 'st1' } })).toBeNull();
      expect(parseCheckoutSession({ metadata: { studioId: 'st1' }, subscription: 123 })).toBeNull();
    });

    it('falls back to null priceId when no line items', () => {
      const session = { metadata: { studioId: 'st1' }, subscription: 'stripe_sub_1' };
      expect(parseCheckoutSession(session)?.priceId).toBeNull();
    });
  });

  describe('extractInvoiceSubscriptionId', () => {
    it('reads legacy invoice.subscription string', () => {
      expect(extractInvoiceSubscriptionId({ subscription: 'sub_123' })).toBe('sub_123');
    });

    it('falls back to invoice.parent.subscription_details.subscription', () => {
      const invoice = {
        subscription: null,
        parent: { subscription_details: { subscription: 'sub_456' } },
      };
      expect(extractInvoiceSubscriptionId(invoice)).toBe('sub_456');
    });

    it('returns null when no subscription id is present in either location', () => {
      expect(extractInvoiceSubscriptionId({})).toBeNull();
      expect(extractInvoiceSubscriptionId({ parent: {} })).toBeNull();
    });
  });

  describe('extractDates', () => {
    it('converts unix seconds into Date objects', () => {
      const dates = extractDates({
        current_period_start: 1735689600,
        current_period_end: 1738368000,
        cancel_at: 1740960000,
        canceled_at: 1741000000,
      });
      expect(dates.periodStart).toEqual(new Date(1735689600 * 1000));
      expect(dates.periodEnd).toEqual(new Date(1738368000 * 1000));
      expect(dates.cancelAt).toEqual(new Date(1740960000 * 1000));
      expect(dates.canceledAt).toEqual(new Date(1741000000 * 1000));
    });

    it('returns null for cancel_at and canceled_at when not set', () => {
      const dates = extractDates({
        current_period_start: 1735689600,
        current_period_end: 1738368000,
        cancel_at: null,
        canceled_at: null,
      });
      expect(dates.cancelAt).toBeNull();
      expect(dates.canceledAt).toBeNull();
    });
  });

  describe('resolveStripePlanChange', () => {
    function makePrisma(plan: { id: string; name: string } | null) {
      return {
        client: {
          plan: { findFirst: jest.fn(() => Promise.resolve(plan)) },
        },
      };
    }

    it('returns the new plan when stripePriceId resolves to a different plan', async () => {
      const prisma = makePrisma({ id: 'plan-2', name: 'Pro Plus' });
      const sub = { items: { data: [{ price: { id: 'price_new' } }] } };
      const result = await resolveStripePlanChange(prisma as any, sub, 'plan-1');
      expect(result).toEqual({ id: 'plan-2', name: 'Pro Plus' });
    });

    it('returns null when no priceId is present in items', async () => {
      const prisma = makePrisma({ id: 'plan-2', name: 'Pro Plus' });
      const result = await resolveStripePlanChange(prisma as any, {}, 'plan-1');
      expect(result).toBeNull();
    });

    it('returns null when plan resolves to the same id (no change)', async () => {
      const prisma = makePrisma({ id: 'plan-1', name: 'Pro' });
      const sub = { items: { data: [{ price: { id: 'price_same' } }] } };
      const result = await resolveStripePlanChange(prisma as any, sub, 'plan-1');
      expect(result).toBeNull();
    });

    it('returns null when no plan matches the price', async () => {
      const prisma = makePrisma(null);
      const sub = { items: { data: [{ price: { id: 'price_unknown' } }] } };
      const result = await resolveStripePlanChange(prisma as any, sub, 'plan-1');
      expect(result).toBeNull();
    });
  });
});
