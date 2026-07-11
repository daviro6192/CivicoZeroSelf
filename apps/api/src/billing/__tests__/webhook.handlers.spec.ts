import {
  handleCheckoutCompleted,
  handleInvoicePaid,
  handleInvoiceFailed,
  handleSubscriptionUpdated,
  handleSubscriptionDeleted,
} from '../webhook.handlers';

const MOCK_SUBSCRIPTION = {
  id: 'sub-1',
  studioId: 'st1',
  planId: 'plan-1',
  stripeSubscriptionId: 'stripe_sub_123',
  currentPeriodStart: new Date('2026-01-01'),
  currentPeriodEnd: new Date('2026-02-01'),
  plan: { id: 'plan-1', name: 'Pro' },
};

const MOCK_ADMIN = { id: 'admin-1', email: 'admin@studio.it' };

const MOCK_PLAN = { id: 'plan-1', name: 'Pro', stripePriceId: 'price_123' };
const MOCK_DEFAULT_PLAN = { id: 'plan-free', name: 'Free', isDefault: true };

function createPrisma() {
  return {
    client: {
      subscription: {
        findFirst: jest.fn(() => Promise.resolve(MOCK_SUBSCRIPTION)),
        create: jest.fn(() => Promise.resolve(MOCK_SUBSCRIPTION)),
        update: jest.fn(() => Promise.resolve(MOCK_SUBSCRIPTION)),
      },
      plan: {
        findFirst: jest.fn(() => Promise.resolve(MOCK_PLAN)),
      },
      payment: {
        findFirst: jest.fn(() => Promise.resolve(null)),
        create: jest.fn(() => Promise.resolve({})),
      },
      studio: {
        update: jest.fn(() => Promise.resolve({})),
      },
      user: {
        findFirst: jest.fn(() => Promise.resolve(MOCK_ADMIN)),
      },
      $transaction: jest.fn((ops: unknown[]) => Promise.resolve(ops)),
    },
  };
}

const email = { send: jest.fn(() => Promise.resolve('job-1')) } as never;
const planFeatures = {
  invalidate: jest.fn(() => Promise.resolve()),
  invalidateByPlan: jest.fn(() => Promise.resolve()),
} as never;
const stripeService = {
  getSubscription: jest.fn(() => Promise.resolve({ items: { data: [{ price: { id: 'price_123' } }] } })),
} as never;

describe('webhook handlers', () => {
  let prisma: ReturnType<typeof createPrisma>;

  beforeEach(() => {
    prisma = createPrisma();
    (email as unknown as { send: jest.Mock }).send.mockClear();
    (planFeatures as unknown as { invalidate: jest.Mock }).invalidate.mockClear();
    (stripeService as unknown as { getSubscription: jest.Mock }).getSubscription.mockClear();
    (stripeService as unknown as { getSubscription: jest.Mock }).getSubscription.mockResolvedValue({
      items: { data: [{ price: { id: 'price_123' } }] },
    });
  });

  describe('handleCheckoutCompleted', () => {
    it('creates subscription and updates studio plan', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      const session = {
        metadata: { studioId: 'st1' },
        subscription: 'stripe_sub_new',
        line_items: { data: [{ price: { id: 'price_123' } }] },
      };
      await handleCheckoutCompleted(
        { prisma: prisma as any, stripeService, transactionalEmail: email, planFeatures },
        session,
      );
      expect(prisma.client.$transaction).toHaveBeenCalled();
    });

    it('falls back to stripe subscription when line_items missing', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      const session = {
        metadata: { studioId: 'st1' },
        subscription: 'stripe_sub_new',
      };
      await handleCheckoutCompleted(
        { prisma: prisma as any, stripeService, transactionalEmail: email, planFeatures },
        session,
      );
      expect((stripeService as unknown as { getSubscription: jest.Mock }).getSubscription).toHaveBeenCalledWith(
        'stripe_sub_new',
      );
      expect(prisma.client.$transaction).toHaveBeenCalled();
    });

    it('skips if subscription already exists (idempotent)', async () => {
      const session = {
        metadata: { studioId: 'st1' },
        subscription: 'stripe_sub_123',
        line_items: { data: [{ price: { id: 'price_123' } }] },
      };
      await handleCheckoutCompleted(
        { prisma: prisma as any, stripeService, transactionalEmail: email, planFeatures },
        session,
      );
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });

    it('skips if missing studioId', async () => {
      const session = { metadata: {}, subscription: 'stripe_sub_new' };
      await handleCheckoutCompleted(
        { prisma: prisma as any, stripeService, transactionalEmail: email, planFeatures },
        session,
      );
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });

    it('skips if missing subscription id', async () => {
      const session = { metadata: { studioId: 'st1' } };
      await handleCheckoutCompleted(
        { prisma: prisma as any, stripeService, transactionalEmail: email, planFeatures },
        session,
      );
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });

    it('skips if no plan found for price', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.client.plan.findFirst as jest.Mock).mockResolvedValue(null);
      const session = {
        metadata: { studioId: 'st1' },
        subscription: 'stripe_sub_new',
        line_items: { data: [{ price: { id: 'price_unknown' } }] },
      };
      await handleCheckoutCompleted(
        { prisma: prisma as any, stripeService, transactionalEmail: email, planFeatures },
        session,
      );
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('handleInvoicePaid', () => {
    it('creates payment and marks subscription active', async () => {
      const invoice = {
        id: 'inv_123',
        subscription: 'stripe_sub_123',
        amount_paid: 2900,
        currency: 'eur',
      };
      await handleInvoicePaid(prisma as any, email, invoice);
      expect(prisma.client.$transaction).toHaveBeenCalled();
    });

    it('skips if payment already exists (idempotent)', async () => {
      (prisma.client.payment.findFirst as jest.Mock).mockResolvedValue({ id: 'existing' });
      const invoice = {
        id: 'inv_123',
        subscription: 'stripe_sub_123',
        amount_paid: 2900,
        currency: 'eur',
      };
      await handleInvoicePaid(prisma as any, email, invoice);
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });

    it('skips if no subscription found', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      const invoice = {
        id: 'inv_123',
        subscription: 'stripe_sub_unknown',
        amount_paid: 2900,
        currency: 'eur',
      };
      await handleInvoicePaid(prisma as any, email, invoice);
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('handleInvoiceFailed', () => {
    it('creates failed payment and sets grace period', async () => {
      const invoice = {
        id: 'inv_456',
        subscription: 'stripe_sub_123',
        amount_due: 2900,
        currency: 'eur',
      };
      await handleInvoiceFailed(prisma as any, email, invoice);
      expect(prisma.client.$transaction).toHaveBeenCalled();
    });

    it('skips if no subscription found', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      const invoice = {
        id: 'inv_456',
        subscription: 'stripe_sub_unknown',
        amount_due: 2900,
        currency: 'eur',
      };
      await handleInvoiceFailed(prisma as any, email, invoice);
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('handleSubscriptionUpdated', () => {
    it('updates subscription period dates', async () => {
      const sub = {
        id: 'stripe_sub_123',
        current_period_start: 1735689600,
        current_period_end: 1738368000,
        cancel_at: null,
        canceled_at: null,
      };
      await handleSubscriptionUpdated(prisma as any, email, planFeatures, sub);
      expect(prisma.client.subscription.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            cancelAt: null,
            canceledAt: null,
          }),
        }),
      );
    });

    it('skips if subscription not found', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      const sub = {
        id: 'stripe_sub_unknown',
        current_period_start: 1735689600,
        current_period_end: 1738368000,
        cancel_at: null,
        canceled_at: null,
      };
      await handleSubscriptionUpdated(prisma as any, email, planFeatures, sub);
      expect(prisma.client.subscription.update).not.toHaveBeenCalled();
    });
  });

  describe('handleSubscriptionDeleted', () => {
    it('marks subscription canceled and downgrades to default plan', async () => {
      (prisma.client.plan.findFirst as jest.Mock).mockResolvedValue(MOCK_DEFAULT_PLAN);
      const sub = { id: 'stripe_sub_123' };
      await handleSubscriptionDeleted(prisma as any, email, planFeatures, sub);
      expect(prisma.client.$transaction).toHaveBeenCalled();
    });

    it('marks subscription canceled without downgrade if no default plan', async () => {
      (prisma.client.plan.findFirst as jest.Mock).mockResolvedValue(null);
      const sub = { id: 'stripe_sub_123' };
      await handleSubscriptionDeleted(prisma as any, email, planFeatures, sub);
      expect(prisma.client.$transaction).toHaveBeenCalled();
    });

    it('skips if subscription not found', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      const sub = { id: 'stripe_sub_unknown' };
      await handleSubscriptionDeleted(prisma as any, email, planFeatures, sub);
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });
  });
});
