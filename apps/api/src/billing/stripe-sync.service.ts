import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { StripeService } from './stripe.service';

@Injectable()
export class StripeSyncService implements OnModuleInit {
  private readonly logger = new Logger(StripeSyncService.name);
  private readonly enabled: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripeService: StripeService,
    private readonly config: ConfigService,
  ) {
    const key = this.config.get<string>('STRIPE_SECRET_KEY') ?? '';
    this.enabled = key.startsWith('sk_');
  }

  async onModuleInit(): Promise<void> {
    if (!this.enabled) {
      this.logger.warn('Stripe sync skipped: no valid STRIPE_SECRET_KEY');
      return;
    }
    await this.syncPlans();
    await this.syncSamplePromotionCode();
  }

  private async syncPlans(): Promise<void> {
    const plans = await this.prisma.client.plan.findMany();
    let synced = 0;

    for (const plan of plans) {
      if (plan.stripeProductId && plan.stripePriceId) {
        continue;
      }

      try {
        const result = await this.syncSinglePlan(plan.id, plan.name, Number(plan.price), plan.period);
        await this.prisma.client.plan.update({
          where: { id: plan.id },
          data: { stripeProductId: result.productId, stripePriceId: result.priceId },
        });
        synced++;
        this.logger.log(`Synced plan "${plan.name}" -> product=${result.productId} price=${result.priceId}`);
      } catch (err) {
        this.logger.error(`Failed to sync plan "${plan.name}": ${(err as Error).message}`);
      }
    }

    if (synced > 0) {
      this.logger.log(`Stripe sync complete: ${String(synced)} plans synced`);
    } else {
      this.logger.log('Stripe sync: all plans already synced');
    }
  }

  private async syncSamplePromotionCode(): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      this.logger.log('Stripe sample promotion code skipped in production');
      return;
    }
    const code = 'WELCOME10';
    const existing = await this.stripeService.stripe.promotionCodes.list({ code, limit: 1 });
    if (existing.data.length > 0) {
      this.logger.log(`Stripe promotion code "${code}" already present`);
      return;
    }

    const coupon = await this.stripeService.stripe.coupons.create({
      percent_off: 10,
      duration: 'once',
      name: 'Welcome 10%',
      metadata: { civicozero_seed: 'welcome' },
    });
    await this.stripeService.stripe.promotionCodes.create({
      promotion: { type: 'coupon', coupon: coupon.id },
      code,
      metadata: { civicozero_seed: 'welcome' },
    });
    this.logger.log(`Stripe promotion code "${code}" created (coupon=${coupon.id})`);
  }

  private async syncSinglePlan(
    planId: string,
    name: string,
    priceEur: number,
    period: string,
  ): Promise<{ productId: string; priceId: string }> {
    const product = await this.stripeService.stripe.products.create({
      name: `CivicoZero - ${name}`,
      metadata: { civicozero_plan_id: planId },
    });

    const price = await this.stripeService.stripe.prices.create({
      product: product.id,
      unit_amount: Math.round(priceEur * 100),
      currency: 'eur',
      recurring: { interval: period === 'year' ? 'year' : 'month' },
      metadata: { civicozero_plan_id: planId },
    });

    return { productId: product.id, priceId: price.id };
  }
}
