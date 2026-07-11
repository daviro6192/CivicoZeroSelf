import { Module } from '@nestjs/common';
import { SuppliersController } from './suppliers.controller';
import { SuppliersService } from './suppliers.service';
import { SupplierRatingsService } from './supplier-ratings.service';
import { SupplierRatingsScheduler } from './supplier-ratings.scheduler';
import { SupplierLinkRequestsController } from './supplier-link-requests.controller';
import { SupplierLinkRequestsService } from './supplier-link-requests.service';

@Module({
  controllers: [SuppliersController, SupplierLinkRequestsController],
  providers: [SuppliersService, SupplierRatingsService, SupplierRatingsScheduler, SupplierLinkRequestsService],
  exports: [SuppliersService, SupplierRatingsService, SupplierLinkRequestsService],
})
export class SuppliersModule {}
