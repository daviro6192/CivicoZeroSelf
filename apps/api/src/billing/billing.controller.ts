import { Controller, Req, Body, Query, Headers, Param, BadRequestException } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CheckoutDto,
  SubscriptionResponseDto,
  PaymentResponseDto,
  PaginatedQueryDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { BillingService } from './billing.service';
import { StripeService } from './stripe.service';
import { AuthenticatedUser } from '../auth/types';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('billing')
export class BillingController {
  constructor(
    private readonly billingService: BillingService,
    private readonly stripeService: StripeService,
  ) {}

  @ControllerDefine({
    method: 'POST',
    path: 'checkout',
    summary: 'create stripe checkout session',
    roles: ['admin'],
    request: CheckoutDto,
    errors: [404],
  })
  async checkout(@Req() req: Request, @Body() dto: CheckoutDto): Promise<{ url: string }> {
    return this.billingService.checkout(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'subscription',
    summary: 'get current subscription',
    roles: ['admin', 'staff'],
    response: SubscriptionResponseDto,
    errors: [404],
  })
  async getSubscription(@Req() req: Request): Promise<SubscriptionResponseDto> {
    return this.billingService.getSubscription(getStudioId(req)) as unknown as Promise<SubscriptionResponseDto>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'payments',
    summary: 'get payment history',
    roles: ['admin'],
    response: PaymentResponseDto,
  })
  async getPayments(
    @Req() req: Request,
    @Query() query: PaginatedQueryDto,
  ): Promise<PaginatedResponseDto<PaymentResponseDto>> {
    return this.billingService.getPayments(getStudioId(req), query) as unknown as Promise<
      PaginatedResponseDto<PaymentResponseDto>
    >;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'payments/:id/invoice-url',
    summary: 'get hosted invoice url for a payment',
    roles: ['admin'],
    errors: [404],
  })
  async getInvoiceUrl(@Req() req: Request, @Param('id') id: string): Promise<{ url: string }> {
    return this.billingService.getInvoiceUrl(getStudioId(req), id);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'cancel',
    summary: 'cancel subscription at end of period',
    roles: ['admin'],
    errors: [404],
  })
  async cancel(@Req() req: Request): Promise<{ message: string }> {
    return this.billingService.cancelSubscription(getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: 'portal',
    summary: 'get stripe billing portal url',
    roles: ['admin'],
    errors: [404],
  })
  async portal(@Req() req: Request): Promise<{ url: string }> {
    return this.billingService.createPortalSession(getStudioId(req), req.headers.referer ?? '/');
  }

  @ControllerDefine({
    method: 'POST',
    path: 'webhook',
    summary: 'stripe webhook endpoint',
    isPublic: true,
    responseStatus: 200,
  })
  async webhook(@Req() req: Request, @Headers('stripe-signature') signature: string): Promise<{ received: boolean }> {
    if (!signature) {
      throw new BadRequestException('Missing stripe-signature header');
    }

    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!rawBody) {
      throw new BadRequestException('Missing raw body');
    }

    const event = this.stripeService.constructWebhookEvent(rawBody, signature);
    await this.billingService.handleWebhook(event);
    return { received: true };
  }
}
