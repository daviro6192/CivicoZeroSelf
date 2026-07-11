jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CheckoutDto: class {},
  SubscriptionResponseDto: class {},
  PaymentResponseDto: class {},
  PaginatedQueryDto: class {},
  PaginatedResponseDto: class {},
}));

import { BadRequestException } from '@nestjs/common';
import { BillingController } from '../billing.controller';

const MOCK_SUBSCRIPTION = { id: 'sub-1', status: 'active' };
const MOCK_PAYMENTS = {
  data: [{ id: 'pay-1', amount: 2900 }],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  return {
    billingService: {
      checkout: jest.fn(() => Promise.resolve({ url: 'https://checkout.stripe.com/s_123' })),
      getSubscription: jest.fn(() => Promise.resolve(MOCK_SUBSCRIPTION)),
      getPayments: jest.fn(() => Promise.resolve(MOCK_PAYMENTS)),
      cancelSubscription: jest.fn(() => Promise.resolve({ message: 'Subscription scheduled for cancellation' })),
      createPortalSession: jest.fn(() => Promise.resolve({ url: 'https://billing.stripe.com/p_123' })),
      handleWebhook: jest.fn(() => Promise.resolve()),
    },
    stripeService: {
      constructWebhookEvent: jest.fn(() => ({ type: 'invoice.paid', data: { object: {} } })),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
    headers: { referer: '/billing' },
  } as any;
}

describe('BillingController', () => {
  let controller: BillingController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new BillingController(mocks.billingService as any, mocks.stripeService as any);
  });

  it('checkout delegates to service', async () => {
    const dto = {
      planId: 'plan-1',
      successUrl: 'https://app.test/success',
      cancelUrl: 'https://app.test/cancel',
    };
    const result = await controller.checkout(mockReq(), dto as any);
    expect(result.url).toBe('https://checkout.stripe.com/s_123');
    expect(mocks.billingService.checkout).toHaveBeenCalledWith('st1', dto);
  });

  it('getSubscription delegates to service', async () => {
    const result = await controller.getSubscription(mockReq());
    expect(result).toEqual(MOCK_SUBSCRIPTION);
    expect(mocks.billingService.getSubscription).toHaveBeenCalledWith('st1');
  });

  it('getPayments delegates to service', async () => {
    const result = await controller.getPayments(mockReq(), {} as any);
    expect(result).toEqual(MOCK_PAYMENTS);
    expect(mocks.billingService.getPayments).toHaveBeenCalledWith('st1', expect.anything());
  });

  it('cancel delegates to service', async () => {
    const result = await controller.cancel(mockReq());
    expect(result.message).toBe('Subscription scheduled for cancellation');
    expect(mocks.billingService.cancelSubscription).toHaveBeenCalledWith('st1');
  });

  it('portal delegates to service with referer', async () => {
    const result = await controller.portal(mockReq());
    expect(result.url).toBe('https://billing.stripe.com/p_123');
    expect(mocks.billingService.createPortalSession).toHaveBeenCalledWith('st1', '/billing');
  });

  it('webhook verifies signature and delegates', async () => {
    const req = { rawBody: Buffer.from('{}'), headers: {} } as any;
    const result = await controller.webhook(req, 'sig_123');
    expect(mocks.stripeService.constructWebhookEvent).toHaveBeenCalledWith(Buffer.from('{}'), 'sig_123');
    expect(mocks.billingService.handleWebhook).toHaveBeenCalled();
    expect(result).toEqual({ received: true });
  });

  it('webhook throws when no signature', async () => {
    const req = { rawBody: Buffer.from('{}'), headers: {} } as any;
    await expect(controller.webhook(req, '')).rejects.toThrow(BadRequestException);
  });

  it('webhook throws when no raw body', async () => {
    const req = { headers: {} } as any;
    await expect(controller.webhook(req, 'sig_123')).rejects.toThrow(BadRequestException);
  });

  it('throws when no studioId', async () => {
    await expect(controller.getSubscription(mockReq(null))).rejects.toThrow('No studio associated');
  });
});
