import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { CheckoutDto, PaginatedQueryDto, paginateQuery, buildPaginationMeta } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { StripeService } from './stripe.service';
import {
  handleCheckoutCompleted,
  handleInvoicePaid,
  handleInvoiceFailed,
  handleSubscriptionUpdated,
  handleSubscriptionDeleted,
} from './webhook.handlers';
import { handlePaymentMethodDetached, handleTrialWillEnd } from './webhook.lifecycle.handlers';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripeService: StripeService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  async checkout(studioId: string, dto: CheckoutDto): Promise<{ url: string }> {
    const plan = await this.prisma.client.plan.findUnique({ where: { id: dto.planId } });
    if (!plan || !plan.stripePriceId) {
      throw new NotFoundException('PLAN_NOT_FOUND');
    }

    const session = await this.stripeService.createCheckoutSession(
      plan.stripePriceId,
      studioId,
      dto.successUrl,
      dto.cancelUrl,
    );

    const url = session.url as string | undefined;
    if (!url) {
      throw new BadRequestException('CHECKOUT_SESSION_FAILED');
    }
    return { url };
  }

  async getSubscription(studioId: string): Promise<Record<string, unknown>> {
    const subscription = await this.prisma.client.subscription.findFirst({
      where: { studioId, status: { not: 'canceled' } },
      include: { plan: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    if (!subscription) {
      throw new NotFoundException('SUBSCRIPTION_NOT_FOUND');
    }
    const { plan, ...rest } = subscription;
    return { ...rest, planName: plan.name } as unknown as Record<string, unknown>;
  }

  async getPayments(
    studioId: string,
    query: PaginatedQueryDto,
  ): Promise<{ data: Record<string, unknown>[]; meta: Record<string, unknown> }> {
    const where = { subscription: { studioId } };
    const [items, total] = await Promise.all([
      this.prisma.client.payment.findMany({ where, ...paginateQuery(query) }),
      this.prisma.client.payment.count({ where }),
    ]);
    return {
      data: items as unknown as Record<string, unknown>[],
      meta: buildPaginationMeta(total, query) as unknown as Record<string, unknown>,
    };
  }

  async getInvoiceUrl(studioId: string, paymentId: string): Promise<{ url: string }> {
    const payment = await this.prisma.client.payment.findFirst({
      where: { id: paymentId, subscription: { studioId } },
    });
    if (!payment) {
      throw new NotFoundException('PAYMENT_NOT_FOUND');
    }
    if (!payment.stripeInvoiceId) {
      throw new NotFoundException('INVOICE_NOT_AVAILABLE');
    }
    const invoice = await this.stripeService.getInvoice(payment.stripeInvoiceId);
    const hosted = invoice.hosted_invoice_url as string | null | undefined;
    const pdf = invoice.invoice_pdf as string | null | undefined;
    const url = hosted ?? pdf;
    if (!url) {
      throw new NotFoundException('INVOICE_URL_NOT_AVAILABLE');
    }
    return { url };
  }

  async cancelSubscription(studioId: string): Promise<{ message: string }> {
    const subscription = await this.prisma.client.subscription.findFirst({
      where: { studioId, status: 'active' },
    });
    if (!subscription) {
      throw new NotFoundException('SUBSCRIPTION_NOT_FOUND');
    }

    if (subscription.stripeSubscriptionId) {
      await this.stripeService.cancelSubscription(subscription.stripeSubscriptionId);
    }

    await this.prisma.client.subscription.update({
      where: { id: subscription.id },
      data: { cancelAt: subscription.currentPeriodEnd },
    });
    return { message: 'Subscription scheduled for cancellation' };
  }

  async createPortalSession(studioId: string, returnUrl: string): Promise<{ url: string }> {
    const subscription = await this.prisma.client.subscription.findFirst({
      where: { studioId, status: { not: 'canceled' } },
    });
    if (!subscription?.stripeSubscriptionId) {
      throw new NotFoundException('SUBSCRIPTION_NOT_FOUND');
    }

    const stripeSub = await this.stripeService.getSubscription(subscription.stripeSubscriptionId);
    const customer = stripeSub.customer as string | { id: string };
    const customerId = typeof customer === 'string' ? customer : customer.id;
    const portal = await this.stripeService.createPortalSession(customerId, returnUrl);
    return { url: portal.url as string };
  }

  async handleWebhook(event: Record<string, unknown>): Promise<void> {
    const type = event.type as string;
    const data = event.data as { object: Record<string, unknown> };
    this.logger.log(`Processing webhook event: ${type}`);

    switch (type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(
          {
            prisma: this.prisma,
            stripeService: this.stripeService,
            transactionalEmail: this.transactionalEmail,
            planFeatures: this.planFeatures,
          },
          data.object,
        );
        break;
      case 'invoice.paid':
        await handleInvoicePaid(this.prisma, this.transactionalEmail, data.object);
        break;
      case 'invoice.payment_failed':
        await handleInvoiceFailed(this.prisma, this.transactionalEmail, data.object);
        break;
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(this.prisma, this.transactionalEmail, this.planFeatures, data.object);
        break;
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(this.prisma, this.transactionalEmail, this.planFeatures, data.object);
        break;
      case 'payment_method.detached':
        await handlePaymentMethodDetached(this.prisma, this.transactionalEmail, this.stripeService, data.object);
        break;
      case 'customer.subscription.trial_will_end':
        await handleTrialWillEnd(this.prisma, this.transactionalEmail, data.object);
        break;
      default:
        this.logger.log(`Unhandled event type: ${type}`);
    }
  }
}
