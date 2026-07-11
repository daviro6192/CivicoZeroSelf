import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminCouponsService } from '../admin-coupons.service';

function basePromo(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'promo_1',
    code: 'WELCOME10',
    active: true,
    created: 1700000000,
    expires_at: null,
    max_redemptions: null,
    times_redeemed: 0,
    restrictions: { first_time_transaction: false },
    promotion: {
      type: 'coupon',
      coupon: {
        id: 'cp_1',
        duration: 'once',
        duration_in_months: null,
        percent_off: 10,
        amount_off: null,
        currency: null,
        applies_to: { products: [] },
      },
    },
    ...overrides,
  };
}

function makeStripe(promo: Record<string, unknown> = basePromo()): {
  stripe: {
    promotionCodes: {
      list: jest.Mock;
      create: jest.Mock;
      retrieve: jest.Mock;
      update: jest.Mock;
    };
    coupons: { create: jest.Mock };
    invoices: { list: jest.Mock };
  };
} {
  return {
    stripe: {
      promotionCodes: {
        list: jest.fn(() => Promise.resolve({ data: [promo] })),
        create: jest.fn(() => Promise.resolve(promo)),
        retrieve: jest.fn(() => Promise.resolve(promo)),
        update: jest.fn(() => Promise.resolve(promo)),
      },
      coupons: {
        create: jest.fn(() => Promise.resolve({ id: 'cp_new' })),
      },
      invoices: {
        list: jest.fn(() => Promise.resolve({ data: [] })),
      },
    },
  };
}

function makePrisma(): {
  client: { studio: { findMany: jest.Mock } };
} {
  return {
    client: {
      studio: { findMany: jest.fn(() => Promise.resolve([])) },
    },
  };
}

describe('AdminCouponsService', () => {
  describe('list', () => {
    it('maps promotion codes with expanded coupon to dto', async () => {
      const stripe = makeStripe();
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      const result = await service.list(false);
      expect(stripe.stripe.promotionCodes.list).toHaveBeenCalledWith(
        expect.objectContaining({ expand: ['data.promotion.coupon'] }),
      );
      expect(result[0]).toMatchObject({
        promotionCodeId: 'promo_1',
        code: 'WELCOME10',
        type: 'percent',
        value: 10,
        duration: 'once',
        active: true,
      });
    });

    it('passes active filter when activeOnly=true', async () => {
      const stripe = makeStripe();
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await service.list(true);
      const args = stripe.stripe.promotionCodes.list.mock.calls[0][0] as Record<string, unknown>;
      expect(args.active).toBe(true);
    });
  });

  describe('create', () => {
    it('creates percent coupon and promotion code', async () => {
      const stripe = makeStripe();
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await service.create({ code: 'welcome10', type: 'percent', value: 10, duration: 'once' });
      const couponArgs = stripe.stripe.coupons.create.mock.calls[0][0] as Record<string, unknown>;
      expect(couponArgs).toMatchObject({ percent_off: 10, duration: 'once', name: 'WELCOME10' });
      const promoArgs = stripe.stripe.promotionCodes.create.mock.calls[0][0] as Record<string, unknown>;
      expect(promoArgs).toMatchObject({
        promotion: { type: 'coupon', coupon: 'cp_new' },
        code: 'WELCOME10',
      });
    });

    it('creates fixed amount coupon with currency and product restriction', async () => {
      const stripe = makeStripe();
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await service.create({
        code: 'FIVE',
        type: 'amount',
        value: 500,
        duration: 'forever',
        productIds: ['prod_1', 'prod_2'],
      });
      const couponArgs = stripe.stripe.coupons.create.mock.calls[0][0] as Record<string, unknown>;
      expect(couponArgs).toMatchObject({
        amount_off: 500,
        currency: 'eur',
        applies_to: { products: ['prod_1', 'prod_2'] },
      });
    });

    it('passes duration_in_months when repeating', async () => {
      const stripe = makeStripe();
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await service.create({
        code: 'REP',
        type: 'percent',
        value: 20,
        duration: 'repeating',
        durationInMonths: 3,
      });
      const couponArgs = stripe.stripe.coupons.create.mock.calls[0][0] as Record<string, unknown>;
      expect(couponArgs.duration_in_months).toBe(3);
    });

    it('rejects percent value out of range', async () => {
      const stripe = makeStripe();
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await expect(service.create({ code: 'X', type: 'percent', value: 150, duration: 'once' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects repeating without durationInMonths', async () => {
      const stripe = makeStripe();
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await expect(service.create({ code: 'X', type: 'percent', value: 10, duration: 'repeating' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects invalid code characters', async () => {
      const stripe = makeStripe();
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await expect(service.create({ code: 'bad code!', type: 'percent', value: 10, duration: 'once' })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('disable', () => {
    it('updates promotion code active=false', async () => {
      const stripe = makeStripe(basePromo({ active: false }));
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await service.disable('promo_1');
      expect(stripe.stripe.promotionCodes.update).toHaveBeenCalledWith('promo_1', { active: false });
    });

    it('throws NotFoundException when stripe rejects', async () => {
      const stripe = makeStripe();
      stripe.stripe.promotionCodes.update.mockRejectedValue(new Error('not found'));
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      await expect(service.disable('promo_x')).rejects.toThrow(NotFoundException);
    });
  });

  describe('listRedemptions', () => {
    it('returns invoices that reference the coupon and maps studio name', async () => {
      const stripe = makeStripe();
      stripe.stripe.invoices.list.mockResolvedValue({
        data: [
          {
            id: 'in_1',
            currency: 'eur',
            subtotal: 1500,
            total: 1350,
            status_transitions: { paid_at: 1700000050 },
            discounts: [{ coupon: 'cp_1', promotion_code: 'promo_1' }],
            subscription: { metadata: { studioId: 'st1' } },
          },
        ],
      });
      const prisma = makePrisma();
      prisma.client.studio.findMany.mockResolvedValue([{ id: 'st1', name: 'Studio 1' }]);
      const service = new AdminCouponsService(stripe as any, prisma as any);
      const redemptions = await service.listRedemptions('promo_1');
      expect(redemptions).toHaveLength(1);
      expect(redemptions[0]).toMatchObject({
        invoiceId: 'in_1',
        amountDiscounted: 150,
        currency: 'eur',
        studioId: 'st1',
        studioName: 'Studio 1',
      });
    });

    it('skips invoices that do not reference this coupon', async () => {
      const stripe = makeStripe();
      stripe.stripe.invoices.list.mockResolvedValue({
        data: [
          {
            id: 'in_2',
            currency: 'eur',
            subtotal: 1500,
            total: 1500,
            discounts: [{ coupon: 'cp_other' }],
            subscription: { metadata: {} },
          },
        ],
      });
      const prisma = makePrisma();
      const service = new AdminCouponsService(stripe as any, prisma as any);
      const redemptions = await service.listRedemptions('promo_1');
      expect(redemptions).toHaveLength(0);
    });
  });
});
