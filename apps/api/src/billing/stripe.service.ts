import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  readonly stripe: InstanceType<typeof Stripe>;

  constructor(private readonly configService: ConfigService) {
    const key = this.configService.get<string>('STRIPE_SECRET_KEY') ?? 'sk_test_placeholder';
    this.stripe = new Stripe(key);
  }

  async createCheckoutSession(
    planPriceId: string,
    studioId: string,
    successUrl: string,
    cancelUrl: string,
  ): Promise<Record<string, unknown>> {
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: planPriceId, quantity: 1 }],
      allow_promotion_codes: true,
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { studioId },
      subscription_data: { metadata: { studioId } },
    });
    return session as unknown as Record<string, unknown>;
  }

  async createPortalSession(customerId: string, returnUrl: string): Promise<Record<string, unknown>> {
    const session = await this.stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return session as unknown as Record<string, unknown>;
  }

  constructWebhookEvent(payload: Buffer, signature: string): Record<string, unknown> {
    const secret = this.configService.getOrThrow<string>('STRIPE_WEBHOOK_SECRET');
    return this.stripe.webhooks.constructEvent(payload, signature, secret) as unknown as Record<string, unknown>;
  }

  async getSubscription(subscriptionId: string): Promise<Record<string, unknown>> {
    const sub = await this.stripe.subscriptions.retrieve(subscriptionId);
    return sub as unknown as Record<string, unknown>;
  }

  async getInvoice(invoiceId: string): Promise<Record<string, unknown>> {
    const invoice = await this.stripe.invoices.retrieve(invoiceId);
    return invoice as unknown as Record<string, unknown>;
  }

  async cancelSubscription(subscriptionId: string): Promise<Record<string, unknown>> {
    const sub = await this.stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
    return sub as unknown as Record<string, unknown>;
  }

  async listSubscriptionsByCustomer(customerId: string): Promise<Record<string, unknown>[]> {
    const result = await this.stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 10 });
    return result.data as unknown as Record<string, unknown>[];
  }
}
