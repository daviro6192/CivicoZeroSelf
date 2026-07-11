import { NotFoundException, BadRequestException } from '@nestjs/common';
import { BillingService } from '../billing.service';

const MOCK_PLAN = {
  id: 'plan-1',
  name: 'Pro',
  stripePriceId: 'price_123',
  isDefault: true,
};

const MOCK_SUBSCRIPTION = {
  id: 'sub-1',
  studioId: 'st1',
  planId: 'plan-1',
  status: 'active',
  stripeSubscriptionId: 'stripe_sub_123',
  currentPeriodStart: new Date('2026-01-01'),
  currentPeriodEnd: new Date('2026-02-01'),
  cancelAt: null,
  canceledAt: null,
  inGracePeriod: false,
  createdAt: new Date('2026-01-01'),
  plan: { name: 'Pro' },
};

const MOCK_PAYMENT = {
  id: 'pay-1',
  amount: 2900,
  currency: 'eur',
  status: 'paid',
  stripeInvoiceId: 'inv_123',
  paidAt: new Date('2026-01-15'),
  createdAt: new Date('2026-01-15'),
  subscription: { studioId: 'st1' },
};

function createMocks() {
  return {
    prisma: {
      client: {
        plan: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_PLAN)),
          findFirst: jest.fn(() => Promise.resolve(MOCK_PLAN)),
        },
        subscription: {
          findFirst: jest.fn(() => Promise.resolve(MOCK_SUBSCRIPTION)),
          update: jest.fn(() => Promise.resolve(MOCK_SUBSCRIPTION)),
          create: jest.fn(() => Promise.resolve(MOCK_SUBSCRIPTION)),
        },
        payment: {
          findMany: jest.fn(() => Promise.resolve([MOCK_PAYMENT])),
          count: jest.fn(() => Promise.resolve(1)),
          findFirst: jest.fn(() => Promise.resolve(null)),
          create: jest.fn(() => Promise.resolve(MOCK_PAYMENT)),
        },
        studio: {
          update: jest.fn(() => Promise.resolve({})),
        },
        user: {
          findFirst: jest.fn(() => Promise.resolve({ id: 'admin-1', email: 'admin@studio.it' })),
        },
        $transaction: jest.fn((ops: unknown[]) => Promise.resolve(ops)),
      },
    },
    stripeService: {
      createCheckoutSession: jest.fn(() => Promise.resolve({ url: 'https://checkout.stripe.com/session_123' })),
      cancelSubscription: jest.fn(() => Promise.resolve({})),
      getSubscription: jest.fn(() => Promise.resolve({ customer: 'cus_123' })),
      createPortalSession: jest.fn(() => Promise.resolve({ url: 'https://billing.stripe.com/portal_123' })),
      constructWebhookEvent: jest.fn(),
      listSubscriptionsByCustomer: jest.fn(() => Promise.resolve([{ id: 'stripe_sub_123' }])),
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('BillingService', () => {
  let service: BillingService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const planFeatures = {
      invalidate: jest.fn(() => Promise.resolve()),
      invalidateByPlan: jest.fn(() => Promise.resolve()),
    };
    service = new BillingService(
      mocks.prisma as any,
      mocks.stripeService as any,
      mocks.transactionalEmail as any,
      planFeatures as any,
    );
  });

  describe('checkout', () => {
    it('creates checkout session and returns url', async () => {
      const result = await service.checkout('st1', {
        planId: 'plan-1',
        successUrl: 'https://app.test/success',
        cancelUrl: 'https://app.test/cancel',
      });
      expect(result.url).toBe('https://checkout.stripe.com/session_123');
      expect(mocks.stripeService.createCheckoutSession).toHaveBeenCalledWith(
        'price_123',
        'st1',
        'https://app.test/success',
        'https://app.test/cancel',
      );
    });

    it('throws NotFoundException when plan not found', async () => {
      (mocks.prisma.client.plan.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(
        service.checkout('st1', {
          planId: 'bad',
          successUrl: 'https://app.test/success',
          cancelUrl: 'https://app.test/cancel',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when plan has no stripe price', async () => {
      (mocks.prisma.client.plan.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_PLAN,
        stripePriceId: null,
      });
      await expect(
        service.checkout('st1', {
          planId: 'plan-1',
          successUrl: 'https://app.test/success',
          cancelUrl: 'https://app.test/cancel',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when checkout session has no url', async () => {
      mocks.stripeService.createCheckoutSession.mockResolvedValue({} as any);
      await expect(
        service.checkout('st1', {
          planId: 'plan-1',
          successUrl: 'https://app.test/success',
          cancelUrl: 'https://app.test/cancel',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getSubscription', () => {
    it('returns subscription data with flat planName', async () => {
      const result = await service.getSubscription('st1');
      expect(result).toHaveProperty('id', 'sub-1');
      expect(result).toHaveProperty('status', 'active');
      expect(result).toHaveProperty('planName', 'Pro');
      expect(result).not.toHaveProperty('plan');
    });

    it('throws NotFoundException when no subscription', async () => {
      (mocks.prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.getSubscription('st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPayments', () => {
    it('returns paginated payments', async () => {
      const result = await service.getPayments('st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
    });
  });

  describe('cancelSubscription', () => {
    it('cancels subscription via stripe and updates db', async () => {
      const result = await service.cancelSubscription('st1');
      expect(result.message).toBe('Subscription scheduled for cancellation');
      expect(mocks.stripeService.cancelSubscription).toHaveBeenCalledWith('stripe_sub_123');
      expect(mocks.prisma.client.subscription.update).toHaveBeenCalled();
    });

    it('throws NotFoundException when no active subscription', async () => {
      (mocks.prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.cancelSubscription('st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('createPortalSession', () => {
    it('returns portal url', async () => {
      const result = await service.createPortalSession('st1', '/billing');
      expect(result.url).toBe('https://billing.stripe.com/portal_123');
    });

    it('throws NotFoundException when no subscription', async () => {
      (mocks.prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.createPortalSession('st1', '/billing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('handleWebhook', () => {
    it('processes checkout.session.completed event', async () => {
      (mocks.prisma.client.subscription.findFirst as jest.Mock).mockResolvedValue(null);
      const event = {
        type: 'checkout.session.completed',
        data: {
          object: {
            metadata: { studioId: 'st1' },
            subscription: 'stripe_sub_new',
            line_items: { data: [{ price: { id: 'price_123' } }] },
          },
        },
      };
      await service.handleWebhook(event);
      expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    });

    it('processes invoice.paid event', async () => {
      const event = {
        type: 'invoice.paid',
        data: {
          object: {
            id: 'inv_456',
            subscription: 'stripe_sub_123',
            amount_paid: 2900,
            currency: 'eur',
          },
        },
      };
      await service.handleWebhook(event);
      expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    });

    it('processes invoice.payment_failed event', async () => {
      const event = {
        type: 'invoice.payment_failed',
        data: {
          object: {
            id: 'inv_789',
            subscription: 'stripe_sub_123',
            amount_due: 2900,
            currency: 'eur',
          },
        },
      };
      await service.handleWebhook(event);
      expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    });

    it('processes customer.subscription.trial_will_end event', async () => {
      const event = {
        type: 'customer.subscription.trial_will_end',
        data: {
          object: { id: 'stripe_sub_123', trial_end: 1742256000 },
        },
      };
      await service.handleWebhook(event);
      expect(mocks.transactionalEmail.send).toHaveBeenCalledWith(
        expect.objectContaining({ templateSlug: 'billing_trial_ending' }),
      );
    });

    it('processes payment_method.detached event', async () => {
      const event = {
        type: 'payment_method.detached',
        data: {
          object: { customer: 'cus_123', card: { brand: 'visa', last4: '4242' } },
        },
      };
      await service.handleWebhook(event);
      expect(mocks.stripeService.listSubscriptionsByCustomer).toHaveBeenCalledWith('cus_123');
      expect(mocks.transactionalEmail.send).toHaveBeenCalledWith(
        expect.objectContaining({ templateSlug: 'billing_payment_method_removed' }),
      );
    });

    it('handles unknown event type gracefully', async () => {
      const event = { type: 'unknown.event', data: { object: {} } };
      await expect(service.handleWebhook(event)).resolves.not.toThrow();
    });
  });
});
