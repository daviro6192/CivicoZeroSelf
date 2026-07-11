import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentsModule } from '../documents/documents.module';
import { BillingModule } from '../billing/billing.module';
import { AdminController } from './admin.controller';
import { AdminCouponsController } from './admin-coupons.controller';
import { AdminAiConfigController } from './admin-ai-config.controller';
import { AdminService } from './admin.service';
import { AdminMetricsService } from './admin-metrics.service';
import { AdminAiService } from './admin-ai.service';
import { AdminImpersonateService } from './admin-impersonate.service';
import { AdminCouponsService } from './admin-coupons.service';

@Module({
  imports: [AuthModule, DocumentsModule, BillingModule],
  controllers: [AdminController, AdminCouponsController, AdminAiConfigController],
  providers: [AdminService, AdminMetricsService, AdminAiService, AdminImpersonateService, AdminCouponsService],
})
export class AdminModule {}
