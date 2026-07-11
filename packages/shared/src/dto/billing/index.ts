import { FieldDefine } from '../../decorators';
import { SUBSCRIPTION_STATUSES, SubscriptionStatus, PAYMENT_STATUSES, PaymentStatus } from '../../types/enums';

// --- Checkout ---

export class CheckoutDto {
  @FieldDefine({ description: 'plan id to subscribe to', format: 'uuid' })
  planId: string;

  @FieldDefine({
    description: 'success redirect url',
    format: 'url',
    example: 'https://civicozero.app/studio/billing/success',
  })
  successUrl: string;

  @FieldDefine({
    description: 'cancel redirect url',
    format: 'url',
    example: 'https://civicozero.app/studio/billing/cancel',
  })
  cancelUrl: string;
}

// --- Subscription Response ---

export class SubscriptionResponseDto {
  @FieldDefine({ description: 'subscription id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'plan name', example: 'Pro' })
  planName: string;

  @FieldDefine({ description: 'subscription status', values: SUBSCRIPTION_STATUSES })
  status: SubscriptionStatus;

  @FieldDefine({ description: 'current period start', type: 'date' })
  currentPeriodStart: string;

  @FieldDefine({ description: 'current period end', type: 'date' })
  currentPeriodEnd: string;

  @FieldDefine({ description: 'scheduled cancellation date', type: 'date', required: false })
  cancelAt?: string;

  @FieldDefine({ description: 'actual cancellation date', type: 'date', required: false })
  canceledAt?: string;

  @FieldDefine({ description: 'whether in grace period after payment failure', type: 'boolean', example: false })
  inGracePeriod: boolean;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Payment Response ---

export class PaymentResponseDto {
  @FieldDefine({ description: 'payment id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'amount in cents', type: 'number', example: 2900 })
  amount: number;

  @FieldDefine({ description: 'currency code', example: 'eur' })
  currency: string;

  @FieldDefine({ description: 'payment status', values: PAYMENT_STATUSES })
  status: PaymentStatus;

  @FieldDefine({ description: 'payment date', type: 'date', required: false })
  paidAt?: string;

  @FieldDefine({ description: 'stripe invoice id', required: false })
  stripeInvoiceId?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}
