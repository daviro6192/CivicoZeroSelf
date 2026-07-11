import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { StripeService } from './stripe.service';
import { StripeSyncService } from './stripe-sync.service';
import { BillingScheduler } from './billing.scheduler';

@Module({
  controllers: [BillingController],
  providers: [BillingService, StripeService, StripeSyncService, BillingScheduler],
  exports: [BillingService, StripeService],
})
export class BillingModule {}
