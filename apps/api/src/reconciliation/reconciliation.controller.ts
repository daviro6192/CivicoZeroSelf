import { Controller, Req, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  ReconciliationDashboardDto,
  ReconciliationQueryDto,
  ConfirmReconciliationDto,
} from '@civicozero/shared';
import { ReconciliationService } from './reconciliation.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@PlanFeature('moduleFinance')
@Controller('reconciliation')
export class ReconciliationController {
  constructor(private readonly reconciliationService: ReconciliationService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'reconciliation dashboard: movements with proposals plus unmatched documents',
    roles: ['admin', 'staff'],
    response: ReconciliationDashboardDto,
    errors: [404],
  })
  async getDashboard(@Req() req: Request, @Query() query: ReconciliationQueryDto): Promise<ReconciliationDashboardDto> {
    return this.reconciliationService.getDashboard(getStudioId(req), query.buildingId);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'confirm',
    summary: 'confirm a reconciliation match locking the movement',
    roles: ['admin', 'staff'],
    request: ConfirmReconciliationDto,
    errors: [400, 404, 409],
  })
  async confirm(@Req() req: Request, @Body() dto: ConfirmReconciliationDto): Promise<{ message: string }> {
    await this.reconciliationService.confirm(getStudioId(req), dto);
    return { message: 'Reconciliation confirmed' };
  }
}
