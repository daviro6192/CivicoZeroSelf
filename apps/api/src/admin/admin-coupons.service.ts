import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import type {
  AdminCouponCreateDto,
  AdminCouponDto,
  AdminCouponRedemptionDto,
  CouponDuration,
  CouponType,
} from '@civicozero/shared';
import { StripeService } from '../billing/stripe.service';
import { PrismaService } from '../prisma/prisma.service';

interface StripeCoupon {
  id: string;
  duration: CouponDuration;
  duration_in_months: number | null;
  percent_off: number | null;
  amount_off: number | null;
  currency: string | null;
  applies_to?: { products: string[] };
}

interface StripePromotionCode {
  id: string;
  code: string;
  active: boolean;
  created: number;
  expires_at: number | null;
  max_redemptions: number | null;
  times_redeemed: number;
  restrictions: { first_time_transaction: boolean };
  promotion: { type: 'coupon'; coupon: StripeCoupon | string };
}

@Injectable()
export class AdminCouponsService {
  constructor(
    private readonly stripeService: StripeService,
    private readonly prisma: PrismaService,
  ) {}

  async list(activeOnly: boolean): Promise<AdminCouponDto[]> {
    const params: Record<string, unknown> = { limit: 100, expand: ['data.promotion.coupon'] };
    if (activeOnly) {
      params.active = true;
    }
    const result = await this.stripeService.stripe.promotionCodes.list(params as never);
    return result.data.map((p) => this.toDto(p as unknown as StripePromotionCode));
  }

  async create(dto: AdminCouponCreateDto): Promise<AdminCouponDto> {
    this.validateCreate(dto);
    const code = dto.code.trim().toUpperCase();
    if (!/^[A-Z0-9-]{1,64}$/.test(code)) {
      throw new BadRequestException('INVALID_CODE');
    }
    const coupon = await this.stripeService.stripe.coupons.create(buildCouponParams(dto, code) as never);
    const promo = await this.stripeService.stripe.promotionCodes.create(
      buildPromoParams(dto, code, coupon.id) as never,
    );
    const fullPromo = await this.stripeService.stripe.promotionCodes.retrieve(promo.id, {
      expand: ['promotion.coupon'],
    } as never);
    return this.toDto(fullPromo as unknown as StripePromotionCode);
  }

  async disable(promotionCodeId: string): Promise<AdminCouponDto> {
    let promo: unknown;
    try {
      promo = await this.stripeService.stripe.promotionCodes.update(promotionCodeId, {
        active: false,
      } as never);
    } catch {
      throw new NotFoundException('PROMOTION_CODE_NOT_FOUND');
    }
    const fullPromo = await this.stripeService.stripe.promotionCodes.retrieve((promo as { id: string }).id, {
      expand: ['promotion.coupon'],
    } as never);
    return this.toDto(fullPromo as unknown as StripePromotionCode);
  }

  async listRedemptions(promotionCodeId: string): Promise<AdminCouponRedemptionDto[]> {
    const promo = (await this.stripeService.stripe.promotionCodes.retrieve(promotionCodeId, {
      expand: ['promotion.coupon'],
    } as never)) as unknown as StripePromotionCode;
    const couponId = typeof promo.promotion.coupon === 'string' ? promo.promotion.coupon : promo.promotion.coupon.id;

    const invoices = await this.stripeService.stripe.invoices.list({
      limit: 100,
      status: 'paid',
      expand: ['data.subscription'],
    } as never);

    const matching = invoices.data.filter((inv) => {
      const discounts = (inv as { discounts?: unknown[] }).discounts ?? [];
      return discounts.some((d) => {
        if (typeof d !== 'object' || d === null) {
          return false;
        }
        const obj = d as { coupon?: string | { id: string }; promotion_code?: string | { id: string } };
        const cid = typeof obj.coupon === 'string' ? obj.coupon : obj.coupon?.id;
        const pid = typeof obj.promotion_code === 'string' ? obj.promotion_code : obj.promotion_code?.id;
        return cid === couponId || pid === promotionCodeId;
      });
    });

    const studioIds = new Set<string>();
    for (const inv of matching) {
      const sub = (inv as { subscription?: { metadata?: { studioId?: string } } | string }).subscription;
      if (sub && typeof sub === 'object') {
        const sid = sub.metadata?.studioId;
        if (sid) {
          studioIds.add(sid);
        }
      }
    }
    const studios = studioIds.size
      ? await this.prisma.client.studio.findMany({
          where: { id: { in: Array.from(studioIds) } },
          select: { id: true, name: true },
        })
      : [];
    const studioNameById = new Map(studios.map((s) => [s.id, s.name]));

    return matching.map((inv) => {
      const sub = (inv as { subscription?: { metadata?: { studioId?: string } } | string }).subscription;
      const studioId = sub && typeof sub === 'object' ? (sub.metadata?.studioId ?? undefined) : undefined;
      const total = (inv as { total: number }).total;
      const subtotal = (inv as { subtotal: number }).subtotal;
      const discounted = Math.max(0, subtotal - total);
      const paidAtSec = (inv as { status_transitions?: { paid_at?: number } }).status_transitions?.paid_at;
      return {
        invoiceId: (inv as { id: string }).id,
        paidAt: paidAtSec ? new Date(paidAtSec * 1000).toISOString() : undefined,
        amountDiscounted: discounted,
        currency: (inv as { currency: string }).currency,
        studioId,
        studioName: studioId ? studioNameById.get(studioId) : undefined,
      };
    });
  }

  private validateCreate(dto: AdminCouponCreateDto): void {
    if (dto.type === 'percent') {
      if (dto.value <= 0 || dto.value > 100) {
        throw new BadRequestException('PERCENT_VALUE_OUT_OF_RANGE');
      }
    } else {
      if (dto.value <= 0) {
        throw new BadRequestException('AMOUNT_VALUE_INVALID');
      }
    }
    if (dto.duration === 'repeating' && (!dto.durationInMonths || dto.durationInMonths < 1)) {
      throw new BadRequestException('DURATION_IN_MONTHS_REQUIRED');
    }
  }

  private toDto(promo: StripePromotionCode): AdminCouponDto {
    return promoToDto(promo);
  }
}

function buildCouponParams(dto: AdminCouponCreateDto, code: string): Record<string, unknown> {
  const params: Record<string, unknown> = {
    duration: dto.duration,
    name: code,
    metadata: { civicozero_admin_created: 'true' },
  };
  if (dto.type === 'percent') {
    params.percent_off = dto.value;
  } else {
    params.amount_off = dto.value;
    params.currency = (dto.currency ?? 'eur').toLowerCase();
  }
  if (dto.duration === 'repeating') {
    params.duration_in_months = dto.durationInMonths;
  }
  if (dto.productIds?.length) {
    params.applies_to = { products: dto.productIds };
  }
  if (dto.maxRedemptions) {
    params.max_redemptions = dto.maxRedemptions;
  }
  if (dto.expiresAt) {
    params.redeem_by = Math.floor(new Date(dto.expiresAt).getTime() / 1000);
  }
  return params;
}

function buildPromoParams(dto: AdminCouponCreateDto, code: string, couponId: string): Record<string, unknown> {
  const params: Record<string, unknown> = {
    promotion: { type: 'coupon', coupon: couponId },
    code,
    metadata: { civicozero_admin_created: 'true' },
  };
  if (dto.maxRedemptions) {
    params.max_redemptions = dto.maxRedemptions;
  }
  if (dto.expiresAt) {
    params.expires_at = Math.floor(new Date(dto.expiresAt).getTime() / 1000);
  }
  if (dto.firstTimeOnly) {
    params.restrictions = { first_time_transaction: true };
  }
  return params;
}

function couponToDtoFields(
  coupon: StripeCoupon,
): Pick<AdminCouponDto, 'type' | 'value' | 'currency' | 'duration' | 'durationInMonths' | 'productIds'> {
  const type: CouponType = coupon.percent_off !== null ? 'percent' : 'amount';
  const value = type === 'percent' ? (coupon.percent_off ?? 0) : (coupon.amount_off ?? 0);
  return {
    type,
    value,
    currency: coupon.currency ?? undefined,
    duration: coupon.duration,
    durationInMonths: coupon.duration_in_months ?? undefined,
    productIds: coupon.applies_to?.products ?? [],
  };
}

function promoToDto(promo: StripePromotionCode): AdminCouponDto {
  const coupon = typeof promo.promotion.coupon === 'string' ? null : promo.promotion.coupon;
  if (!coupon) {
    throw new BadRequestException('COUPON_NOT_EXPANDED');
  }
  return {
    promotionCodeId: promo.id,
    code: promo.code,
    couponId: coupon.id,
    ...couponToDtoFields(coupon),
    active: promo.active,
    maxRedemptions: promo.max_redemptions ?? undefined,
    timesRedeemed: promo.times_redeemed,
    firstTimeOnly: promo.restrictions.first_time_transaction,
    expiresAt: promo.expires_at ? new Date(promo.expires_at * 1000).toISOString() : undefined,
    createdAt: new Date(promo.created * 1000).toISOString(),
  };
}
