import { StripeService } from '../stripe.service';

function createMockStripe() {
  return {
    checkout: {
      sessions: {
        create: jest.fn(() => Promise.resolve({ id: 'cs_123', url: 'https://checkout.stripe.com/cs_123' })),
      },
    },
    billingPortal: {
      sessions: {
        create: jest.fn(() => Promise.resolve({ id: 'bps_123', url: 'https://billing.stripe.com/bps_123' })),
      },
    },
    subscriptions: {
      retrieve: jest.fn(() => Promise.resolve({ id: 'sub_123', customer: 'cus_123' })),
      update: jest.fn(() => Promise.resolve({ id: 'sub_123', cancel_at_period_end: true })),
      list: jest.fn(() => Promise.resolve({ data: [{ id: 'sub_123' }, { id: 'sub_456' }] })),
    },
    webhooks: {
      constructEvent: jest.fn(() => ({ id: 'evt_123', type: 'invoice.paid' })),
    },
  };
}

function createService(): { service: StripeService; mockStripe: ReturnType<typeof createMockStripe> } {
  const mockConfig = {
    get: jest.fn(() => undefined),
    getOrThrow: jest.fn((key: string) => {
      const values: Record<string, string> = { STRIPE_WEBHOOK_SECRET: 'whsec_123' };
      return values[key] ?? '';
    }),
  };
  const service = Object.create(StripeService.prototype);
  const mockStripe = createMockStripe();
  service.stripe = mockStripe;
  service.configService = mockConfig;
  return { service, mockStripe };
}

describe('StripeService', () => {
  let service: StripeService;
  let mockStripe: ReturnType<typeof createMockStripe>;

  beforeEach(() => {
    const result = createService();
    service = result.service;
    mockStripe = result.mockStripe;
  });

  describe('createCheckoutSession', () => {
    it('creates a checkout session with correct params', async () => {
      const result = await service.createCheckoutSession('price_123', 'st1', '/success', '/cancel');
      expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'subscription',
          line_items: [{ price: 'price_123', quantity: 1 }],
          allow_promotion_codes: true,
          success_url: '/success',
          cancel_url: '/cancel',
          metadata: { studioId: 'st1' },
        }),
      );
      expect(result).toHaveProperty('url');
    });
  });

  describe('createPortalSession', () => {
    it('creates a billing portal session', async () => {
      const result = await service.createPortalSession('cus_123', '/billing');
      expect(mockStripe.billingPortal.sessions.create).toHaveBeenCalledWith({
        customer: 'cus_123',
        return_url: '/billing',
      });
      expect(result).toHaveProperty('url');
    });
  });

  describe('constructWebhookEvent', () => {
    it('verifies webhook signature', () => {
      const payload = Buffer.from('{}');
      const result = service.constructWebhookEvent(payload, 'sig_123');
      expect(mockStripe.webhooks.constructEvent).toHaveBeenCalledWith(payload, 'sig_123', 'whsec_123');
      expect(result).toHaveProperty('type', 'invoice.paid');
    });
  });

  describe('getSubscription', () => {
    it('retrieves subscription by id', async () => {
      const result = await service.getSubscription('sub_123');
      expect(mockStripe.subscriptions.retrieve).toHaveBeenCalledWith('sub_123');
      expect(result).toHaveProperty('id', 'sub_123');
    });
  });

  describe('cancelSubscription', () => {
    it('sets cancel_at_period_end to true', async () => {
      const result = await service.cancelSubscription('sub_123');
      expect(mockStripe.subscriptions.update).toHaveBeenCalledWith('sub_123', {
        cancel_at_period_end: true,
      });
      expect(result).toHaveProperty('cancel_at_period_end', true);
    });
  });

  describe('listSubscriptionsByCustomer', () => {
    it('lists subscriptions for a stripe customer', async () => {
      const result = await service.listSubscriptionsByCustomer('cus_123');
      expect(mockStripe.subscriptions.list).toHaveBeenCalledWith({
        customer: 'cus_123',
        status: 'all',
        limit: 10,
      });
      expect(result).toHaveLength(2);
    });
  });
});
