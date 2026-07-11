import { Controller, Req, Param, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  ListSupplierLinkRequestsQueryDto,
  SupplierLinkRequestResponseDto,
  SupplierLinkRequestSummaryDto,
  SupplierResponseDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { SupplierLinkRequestsService } from './supplier-link-requests.service';
import { AuthenticatedUser } from '../auth/types';

@Controller('supplier-link-requests')
export class SupplierLinkRequestsController {
  constructor(private readonly service: SupplierLinkRequestsService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list link requests for the logged supplier user',
    roles: ['supplier'],
    response: SupplierLinkRequestResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListSupplierLinkRequestsQueryDto,
  ): Promise<PaginatedResponseDto<SupplierLinkRequestResponseDto>> {
    const user = req.user as AuthenticatedUser;
    return this.service.listForUser(user.id, query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'summary',
    summary: 'count of pending link requests for the supplier (used by dashboard banner)',
    roles: ['supplier'],
    response: SupplierLinkRequestSummaryDto,
  })
  async summary(@Req() req: Request): Promise<SupplierLinkRequestSummaryDto> {
    const user = req.user as AuthenticatedUser;
    return this.service.getSummaryForUser(user.id);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':id/accept',
    summary: 'accept a link request and create the supplier record',
    roles: ['supplier'],
    params: { id: { type: 'uuid', description: 'link request id' } },
    response: SupplierResponseDto,
    errors: [400, 404, 409],
  })
  async accept(@Req() req: Request, @Param('id') id: string): Promise<SupplierResponseDto> {
    const user = req.user as AuthenticatedUser;
    return this.service.accept(id, user.id);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':id/reject',
    summary: 'reject a link request',
    roles: ['supplier'],
    params: { id: { type: 'uuid', description: 'link request id' } },
    errors: [400, 404],
  })
  async reject(@Req() req: Request, @Param('id') id: string): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    return this.service.reject(id, user.id);
  }
}
