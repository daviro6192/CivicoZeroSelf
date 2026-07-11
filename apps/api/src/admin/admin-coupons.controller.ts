import { Controller, Query, Param, Body } from '@nestjs/common';
import { ControllerDefine, AdminCouponCreateDto, AdminCouponDto, AdminCouponRedemptionDto } from '@civicozero/shared';
import { AdminCouponsService } from './admin-coupons.service';

@Controller('admin/coupons')
export class AdminCouponsController {
  constructor(private readonly couponsService: AdminCouponsService) {}

  @ControllerDefine({
    method: 'GET',
    path: '',
    summary: 'list stripe promotion codes (super-admin)',
    roles: ['superuser'],
    response: AdminCouponDto,
  })
  async list(@Query('active') active?: string): Promise<AdminCouponDto[]> {
    return this.couponsService.list(active === 'true');
  }

  @ControllerDefine({
    method: 'POST',
    path: '',
    summary: 'create coupon and promotion code on stripe (super-admin)',
    roles: ['superuser'],
    request: AdminCouponCreateDto,
    response: AdminCouponDto,
    errors: [400],
  })
  async create(@Body() dto: AdminCouponCreateDto): Promise<AdminCouponDto> {
    return this.couponsService.create(dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':promotionCodeId/disable',
    summary: 'disable a promotion code (super-admin)',
    roles: ['superuser'],
    response: AdminCouponDto,
    errors: [404],
  })
  async disable(@Param('promotionCodeId') promotionCodeId: string): Promise<AdminCouponDto> {
    return this.couponsService.disable(promotionCodeId);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':promotionCodeId/redemptions',
    summary: 'list invoices that used this promotion code (super-admin)',
    roles: ['superuser'],
    response: AdminCouponRedemptionDto,
    errors: [404],
  })
  async redemptions(@Param('promotionCodeId') promotionCodeId: string): Promise<AdminCouponRedemptionDto[]> {
    return this.couponsService.listRedemptions(promotionCodeId);
  }
}
