import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  AccountResponseDto,
  CreateAccountDto,
  UpdateAccountDto,
  ListAccountsQueryDto,
  SeedAccountsDto,
  UpdateNotaIntegrativaDto,
} from '@civicozero/shared';
import { AccountsService } from './accounts.service';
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
@Controller('accounting/accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list the chart of accounts of a building',
    roles: ['admin', 'staff'],
    response: AccountResponseDto,
    errors: [404],
  })
  async list(@Req() req: Request, @Query() query: ListAccountsQueryDto): Promise<AccountResponseDto[]> {
    return this.accountsService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create an account in the building chart',
    roles: ['admin', 'staff'],
    request: CreateAccountDto,
    response: AccountResponseDto,
    errors: [400, 404, 409],
  })
  async create(@Req() req: Request, @Body() dto: CreateAccountDto): Promise<AccountResponseDto> {
    return this.accountsService.create(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'seed',
    summary: 'seed the default chart of accounts, or sync the missing default accounts',
    roles: ['admin', 'staff'],
    request: SeedAccountsDto,
    response: AccountResponseDto,
    errors: [404],
  })
  async seed(@Req() req: Request, @Body() dto: SeedAccountsDto): Promise<AccountResponseDto[]> {
    return this.accountsService.seed(getStudioId(req), dto.buildingId);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':accountId',
    summary: 'update account code or name',
    roles: ['admin', 'staff'],
    params: { accountId: { type: 'uuid', description: 'account id' } },
    request: UpdateAccountDto,
    response: AccountResponseDto,
    errors: [404, 409],
  })
  async update(
    @Req() req: Request,
    @Param('accountId') accountId: string,
    @Body() dto: UpdateAccountDto,
  ): Promise<AccountResponseDto> {
    return this.accountsService.update(accountId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':accountId/nota-integrativa',
    summary: 'set or clear the nota integrativa text of an account',
    roles: ['admin', 'staff'],
    params: { accountId: { type: 'uuid', description: 'account id' } },
    request: UpdateNotaIntegrativaDto,
    response: AccountResponseDto,
    errors: [404],
  })
  async updateNota(
    @Req() req: Request,
    @Param('accountId') accountId: string,
    @Body() dto: UpdateNotaIntegrativaDto,
  ): Promise<AccountResponseDto> {
    return this.accountsService.updateNota(accountId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':accountId',
    summary: 'deactivate an account without journal lines or children',
    roles: ['admin'],
    params: { accountId: { type: 'uuid', description: 'account id' } },
    errors: [404, 409],
  })
  async delete(@Req() req: Request, @Param('accountId') accountId: string): Promise<{ message: string }> {
    await this.accountsService.delete(accountId, getStudioId(req));
    return { message: 'Account deactivated' };
  }
}
