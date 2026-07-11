import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateBalanceSheetDto,
  UpdateBalanceSheetDto,
  LockBalanceSheetDto,
  ApplyBalanceProposalDto,
  BalanceSheetResponseDto,
  ExpenseDistributionDto,
  ListBalanceSheetsQueryDto,
  PaginatedResponseDto,
  CreateBalanceSheetFromDocumentDto,
} from '@civicozero/shared';
import { BalanceSheetsService } from './balance-sheets.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

function getUserId(req: Request): string {
  return (req.user as AuthenticatedUser).id;
}

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@PlanFeature('moduleFinance')
@Controller('balance-sheets')
export class BalanceSheetsController {
  constructor(private readonly service: BalanceSheetsService) {}

  @ControllerDefine({
    method: 'GET',
    path: 'condomino',
    summary: 'list balance sheets for the authenticated condomino',
    allAuthenticated: true,
    response: BalanceSheetResponseDto,
  })
  async listForCondomino(
    @Req() req: Request,
    @Query() query: ListBalanceSheetsQueryDto,
  ): Promise<PaginatedResponseDto<BalanceSheetResponseDto>> {
    return this.service.listForCondomino(getUser(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'condomino/:id',
    summary: 'get balance sheet detail for the authenticated condomino',
    allAuthenticated: true,
    params: { id: { type: 'uuid', description: 'balance sheet id' } },
    response: BalanceSheetResponseDto,
    errors: [404],
  })
  async getForCondomino(@Req() req: Request, @Param('id') id: string): Promise<BalanceSheetResponseDto> {
    return this.service.getForCondomino(id, getUser(req));
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list balance sheets with pagination and filters',
    roles: ['admin', 'staff'],
    response: BalanceSheetResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListBalanceSheetsQueryDto,
  ): Promise<PaginatedResponseDto<BalanceSheetResponseDto>> {
    return this.service.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':id',
    summary: 'get balance sheet detail',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'balance sheet id' } },
    errors: [404],
  })
  async get(@Req() req: Request, @Param('id') id: string): Promise<BalanceSheetResponseDto> {
    return this.service.get(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a balance sheet (consuntivo or preventivo)',
    roles: ['admin'],
    errors: [404, 409],
  })
  async create(@Req() req: Request, @Body() dto: CreateBalanceSheetDto): Promise<BalanceSheetResponseDto> {
    return this.service.create(getStudioId(req), getUserId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'from-document',
    summary: 'create balance sheet from ai-extracted document, linked to source document',
    roles: ['admin'],
    request: CreateBalanceSheetFromDocumentDto,
    response: BalanceSheetResponseDto,
    errors: [400, 404, 409],
  })
  async createFromDocument(
    @Req() req: Request,
    @Body() dto: CreateBalanceSheetFromDocumentDto,
  ): Promise<BalanceSheetResponseDto> {
    return this.service.createFromDocument(getStudioId(req), getUserId(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':id',
    summary: 'update balance sheet lines',
    roles: ['admin'],
    params: { id: { type: 'uuid', description: 'balance sheet id' } },
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateBalanceSheetDto,
  ): Promise<BalanceSheetResponseDto> {
    return this.service.update(id, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':id',
    summary: 'delete a balance sheet',
    roles: ['admin'],
    params: { id: { type: 'uuid', description: 'balance sheet id' } },
    errors: [404, 409],
  })
  async delete(@Req() req: Request, @Param('id') id: string): Promise<void> {
    return this.service.delete(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':id/lock',
    summary: 'lock a balance sheet after approval (manual admin action)',
    roles: ['admin'],
    request: LockBalanceSheetDto,
    response: BalanceSheetResponseDto,
    params: { id: { type: 'uuid', description: 'balance sheet id' } },
    errors: [404],
  })
  async lock(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: LockBalanceSheetDto,
  ): Promise<BalanceSheetResponseDto> {
    return this.service.lock(id, getStudioId(req), getUserId(req), dto.reason);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'apply-proposal',
    summary: 'add or increment a consuntivo line from a transaction proposal',
    roles: ['admin'],
    request: ApplyBalanceProposalDto,
    response: BalanceSheetResponseDto,
    errors: [404, 409],
  })
  async applyProposal(@Req() req: Request, @Body() dto: ApplyBalanceProposalDto): Promise<BalanceSheetResponseDto> {
    return this.service.applyProposal(getStudioId(req), getUserId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':id/unlock',
    summary: 'unlock a previously locked balance sheet',
    roles: ['admin'],
    response: BalanceSheetResponseDto,
    params: { id: { type: 'uuid', description: 'balance sheet id' } },
    errors: [404],
  })
  async unlock(@Req() req: Request, @Param('id') id: string): Promise<BalanceSheetResponseDto> {
    return this.service.unlock(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: 'distribution/:buildingId/:year',
    summary: 'get expense distribution by millesimi for a building and year',
    roles: ['admin', 'staff'],
    params: {
      buildingId: { type: 'uuid', description: 'building id' },
      year: { type: 'number', description: 'fiscal year' },
    },
    errors: [404],
  })
  async distribution(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
    @Param('year') year: string,
  ): Promise<ExpenseDistributionDto[]> {
    return this.service.getDistribution(buildingId, getStudioId(req), parseInt(year, 10));
  }
}
