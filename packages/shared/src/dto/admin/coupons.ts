import { FieldDefine } from '../../decorators';

export const COUPON_TYPES = ['percent', 'amount'] as const;
export type CouponType = (typeof COUPON_TYPES)[number];

export const COUPON_DURATIONS = ['once', 'forever', 'repeating'] as const;
export type CouponDuration = (typeof COUPON_DURATIONS)[number];

export class AdminCouponCreateDto {
  @FieldDefine({
    description: 'customer-facing promotion code',
    minLength: 1,
    maxLength: 64,
    example: 'WELCOME10',
  })
  code: string;

  @FieldDefine({ description: 'discount type', values: COUPON_TYPES })
  type: CouponType;

  @FieldDefine({
    description: 'discount value (percent 0-100, or amount in cents for fixed)',
    type: 'number',
    example: 10,
  })
  value: number;

  @FieldDefine({ description: 'currency for fixed amount discounts', required: false, example: 'eur' })
  currency?: string;

  @FieldDefine({ description: 'how the discount applies over time', values: COUPON_DURATIONS })
  duration: CouponDuration;

  @FieldDefine({
    description: 'months when duration is repeating',
    type: 'number',
    required: false,
    example: 3,
  })
  durationInMonths?: number;

  @FieldDefine({
    description: 'restrict to these stripe product ids; omit to apply on all',
    type: ['string'],
    required: false,
  })
  productIds?: string[];

  @FieldDefine({ description: 'max total redemptions across all customers', type: 'number', required: false })
  maxRedemptions?: number;

  @FieldDefine({ description: 'expiration timestamp ISO', type: 'date', required: false })
  expiresAt?: string;

  @FieldDefine({ description: 'restrict to first-time customers only', type: 'boolean', required: false })
  firstTimeOnly?: boolean;
}

export class AdminCouponDto {
  @FieldDefine({ description: 'promotion code id' })
  promotionCodeId: string;

  @FieldDefine({ description: 'customer-facing code' })
  code: string;

  @FieldDefine({ description: 'underlying coupon id' })
  couponId: string;

  @FieldDefine({ description: 'discount type', values: COUPON_TYPES })
  type: CouponType;

  @FieldDefine({ description: 'discount value (percent or cents)', type: 'number' })
  value: number;

  @FieldDefine({ description: 'currency for fixed amount', required: false })
  currency?: string;

  @FieldDefine({ description: 'duration', values: COUPON_DURATIONS })
  duration: CouponDuration;

  @FieldDefine({ description: 'months when duration is repeating', type: 'number', required: false })
  durationInMonths?: number;

  @FieldDefine({ description: 'is the promotion code currently active', type: 'boolean' })
  active: boolean;

  @FieldDefine({ description: 'restricted to these stripe product ids', type: ['string'] })
  productIds: string[];

  @FieldDefine({ description: 'max total redemptions', type: 'number', required: false })
  maxRedemptions?: number;

  @FieldDefine({ description: 'redemptions used so far', type: 'number' })
  timesRedeemed: number;

  @FieldDefine({ description: 'first-time customers only', type: 'boolean' })
  firstTimeOnly: boolean;

  @FieldDefine({ description: 'expiration ISO', type: 'date', required: false })
  expiresAt?: string;

  @FieldDefine({ description: 'creation ISO', type: 'date' })
  createdAt: string;
}

export class AdminCouponRedemptionDto {
  @FieldDefine({ description: 'stripe invoice id' })
  invoiceId: string;

  @FieldDefine({ description: 'invoice paid timestamp ISO', type: 'date', required: false })
  paidAt?: string;

  @FieldDefine({ description: 'amount discounted in cents', type: 'number' })
  amountDiscounted: number;

  @FieldDefine({ description: 'currency', example: 'eur' })
  currency: string;

  @FieldDefine({ description: 'studio id (if mappable from subscription metadata)', required: false })
  studioId?: string;

  @FieldDefine({ description: 'studio name', required: false })
  studioName?: string;
}
