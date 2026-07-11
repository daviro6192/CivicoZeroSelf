import { handlePaymentMethodDetached, handleTrialWillEnd } from '../webhook.lifecycle.handlers';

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

function createPrisma() {
  return {
    client: {
      subscription: {
        findFirst: jest.fn(() => Promise.resolve(MOCK_SUBSCRIPTION)),
      },
      user: {
        findFirst: jest.fn(() => Promise.resolve(MOCK_ADMIN)),
      },
    },
  };
}

const email = { send: jest.fn(() => Promise.resolve('job-1')) } as never;
const stripe = {
  listSubscriptionsByCustomer: jest.fn(() => Promise.resolve([{ id: 'stripe_sub_123' }])),
} as never;

describe('webhook lifecycle handlers', () => {
  let prisma: ReturnType<typeof createPrisma>;

  beforeEach(() => {
    prisma = createPrisma();
    (email as unknown as { send: jest.Mock }).send.mockClear();
    (stripe as unknown as { listSubscriptionsByCustomer: jest.Mock }).listSubscriptionsByCustomer.mockClear();
    (stripe as unknown as { listSubscriptionsByCustomer: jest.Mock }).listSubscriptionsByCustomer.mockResolvedValue([
      { id: 'stripe_sub_123' },
    ]);
  });

  describe('handleTrialWillEnd', () => {
    it('sends trial-ending email when subscription matches', async () => {
      const sub = { id: 'stripe_sub_123', trial_end: 1742256000 };
      await handleTrialWillEnd(prisma as any, email, sub);
      expect((email as unknown as { send: jest.Mock }).send).toHaveBeenCalledWith(
        expect.objectContaining({ templateSlug: 'billing_trial_ending' }),
      );
    });

    it('skips when stripe id is missing', async () => {
      await handleTrialWillEnd(prisma as any, email, { trial_end: 1742256000 });
      expect((email as unknown as { send: jest.Mock }).send).not.toHaveBeenCalled();
    });

    it('skips when trial_end is missing', async () => {
      await handleTrialWillEnd(prisma as any, email, { id: 'stripe_sub_123' });
      expect((email as unknown as { send: jest.Mock }).send).not.toHaveBeenCalled();
    });

    it('skips when no local subscription found', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      await handleTrialWillEnd(prisma as any, email, { id: 'stripe_sub_unknown', trial_end: 1742256000 });
      expect((email as unknown as { send: jest.Mock }).send).not.toHaveBeenCalled();
    });

    it('does not throw when admin is missing', async () => {
      (prisma.client.user.findFirst as jest.Mock).mockResolvedValue(null);
      await handleTrialWillEnd(prisma as any, email, { id: 'stripe_sub_123', trial_end: 1742256000 });
      expect((email as unknown as { send: jest.Mock }).send).not.toHaveBeenCalled();
    });
  });

  describe('handlePaymentMethodDetached', () => {
    it('sends payment-method-removed email to studio admin', async () => {
      const pm = { customer: 'cus_123', card: { brand: 'visa', last4: '4242' } };
      await handlePaymentMethodDetached(prisma as any, email, stripe, pm);
      expect((email as unknown as { send: jest.Mock }).send).toHaveBeenCalledWith(
        expect.objectContaining({ templateSlug: 'billing_payment_method_removed' }),
      );
    });

    it('skips when payment method has no customer', async () => {
      await handlePaymentMethodDetached(prisma as any, email, stripe, { card: { brand: 'visa', last4: '4242' } });
      expect((email as unknown as { send: jest.Mock }).send).not.toHaveBeenCalled();
    });

    it('skips when stripe returns no subscriptions for customer', async () => {
      (stripe as unknown as { listSubscriptionsByCustomer: jest.Mock }).listSubscriptionsByCustomer.mockResolvedValue(
        [],
      );
      await handlePaymentMethodDetached(prisma as any, email, stripe, { customer: 'cus_123' });
      expect((email as unknown as { send: jest.Mock }).send).not.toHaveBeenCalled();
    });

    it('skips when no local subscription matches stripe id', async () => {
      (prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      await handlePaymentMethodDetached(prisma as any, email, stripe, { customer: 'cus_123' });
      expect((email as unknown as { send: jest.Mock }).send).not.toHaveBeenCalled();
    });

    it('does not throw when admin is missing', async () => {
      (prisma.client.user.findFirst as jest.Mock).mockResolvedValue(null);
      await handlePaymentMethodDetached(prisma as any, email, stripe, { customer: 'cus_123' });
      expect((email as unknown as { send: jest.Mock }).send).not.toHaveBeenCalled();
    });
  });
});
