import { Controller, Req, Query, Body, Param } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  GetBudgetQueryDto,
  CreateBudgetFromConsuntivoDto,
  UpdateBudgetDto,
  BudgetResponseDto,
} from '@civicozero/shared';
import { BudgetsService } from './budgets.service';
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
@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'get the budget (preventivo) of a building for a fiscal year',
    roles: ['admin', 'staff'],
    response: BudgetResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Query() query: GetBudgetQueryDto): Promise<BudgetResponseDto> {
    return this.budgetsService.get(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'copy-from-consuntivo',
    summary: 'create a budget cloning the expense lines of a previous consuntivo with a flat variation',
    roles: ['admin', 'staff'],
    request: CreateBudgetFromConsuntivoDto,
    response: BudgetResponseDto,
    errors: [404, 409],
  })
  async copyFromConsuntivo(
    @Req() req: Request,
    @Body() dto: CreateBudgetFromConsuntivoDto,
  ): Promise<BudgetResponseDto> {
    return this.budgetsService.createFromConsuntivo(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':budgetId',
    summary: 'replace the budget lines and notes',
    roles: ['admin', 'staff'],
    params: { budgetId: { type: 'uuid', description: 'budget id' } },
    request: UpdateBudgetDto,
    response: BudgetResponseDto,
    errors: [400, 404],
  })
  async update(
    @Req() req: Request,
    @Param('budgetId') budgetId: string,
    @Body() dto: UpdateBudgetDto,
  ): Promise<BudgetResponseDto> {
    return this.budgetsService.update(budgetId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':budgetId',
    summary: 'delete a budget with its lines',
    roles: ['admin'],
    params: { budgetId: { type: 'uuid', description: 'budget id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('budgetId') budgetId: string): Promise<{ message: string }> {
    await this.budgetsService.delete(budgetId, getStudioId(req));
    return { message: 'Budget deleted' };
  }
}
