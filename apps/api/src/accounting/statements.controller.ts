import { Controller, Req, Query } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, StatementQueryDto, StatementResponseDto, ConsuntivoResponseDto } from '@civicozero/shared';
import { StatementsService } from './statements.service';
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
@Controller('accounting/statements')
export class StatementsController {
  constructor(private readonly statementsService: StatementsService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'get the multi-part statement (stato patrimoniale, conto economico, nota integrativa)',
    roles: ['admin', 'staff'],
    response: StatementResponseDto,
    errors: [404],
  })
  async getStatement(@Req() req: Request, @Query() query: StatementQueryDto): Promise<StatementResponseDto> {
    return this.statementsService.getStatement(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'consuntivo',
    summary: 'get the consuntivo of the fiscal year, grouped by mastro and derived from the ledger',
    roles: ['admin', 'staff'],
    response: ConsuntivoResponseDto,
    errors: [404],
  })
  async getConsuntivo(@Req() req: Request, @Query() query: StatementQueryDto): Promise<ConsuntivoResponseDto> {
    return this.statementsService.getConsuntivo(getStudioId(req), query);
  }
}
