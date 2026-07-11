import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateTransactionDto,
  UpdateTransactionDto,
  TransactionResponseDto,
  CreateTransactionResponseDto,
  BulkCreateTransactionsDto,
  BulkCreateTransactionsResponseDto,
  ListTransactionsQueryDto,
  CashBalanceResponseDto,
  ReserveFundStatusResponseDto,
  BalanceHistoryQueryDto,
  BalanceHistoryResponseDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { TransactionsService } from './transactions.service';
import { AuthenticatedUser } from '../auth/types';
import { PrismaService } from '../prisma/prisma.service';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';
import { resolveAccessContext } from '../auth/access-context';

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

@PlanFeature('moduleFinance')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly transactionsService: TransactionsService,
    private readonly prisma: PrismaService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list transactions with pagination, search and filters',
    roles: ['admin', 'staff', 'condomino'],
    response: TransactionResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListTransactionsQueryDto,
  ): Promise<PaginatedResponseDto<TransactionResponseDto>> {
    const ctx = await resolveAccessContext(this.prisma, req);
    if (ctx.isCondomino && ctx.condominoId) {
      query.condominoId = ctx.condominoId;
    }
    return this.transactionsService.list(ctx.studioId, query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new transaction with duplicate detection',
    roles: ['admin', 'staff'],
    request: CreateTransactionDto,
    response: CreateTransactionResponseDto,
    errors: [400, 404],
  })
  async create(@Req() req: Request, @Body() dto: CreateTransactionDto): Promise<CreateTransactionResponseDto> {
    return this.transactionsService.create(getStudioId(req), getUserId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'bulk',
    summary: 'bulk create transactions from parsed spreadsheet',
    roles: ['admin', 'staff'],
    request: BulkCreateTransactionsDto,
    response: BulkCreateTransactionsResponseDto,
    errors: [400, 404],
  })
  async createBulk(
    @Req() req: Request,
    @Body() dto: BulkCreateTransactionsDto,
  ): Promise<BulkCreateTransactionsResponseDto> {
    return this.transactionsService.createBulk(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'balance',
    summary: 'get cash balance for a building',
    roles: ['admin', 'staff'],
    response: CashBalanceResponseDto,
    errors: [404],
  })
  async getBalance(@Req() req: Request, @Query('buildingId') buildingId: string): Promise<CashBalanceResponseDto> {
    return this.transactionsService.getBalance(getStudioId(req), buildingId);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'reserve-fund',
    summary: 'get reserve fund compliance status for a building',
    roles: ['admin', 'staff'],
    response: ReserveFundStatusResponseDto,
    errors: [404],
  })
  async getReserveFundStatus(
    @Req() req: Request,
    @Query('buildingId') buildingId: string,
  ): Promise<ReserveFundStatusResponseDto> {
    return this.transactionsService.getReserveFundStatus(getStudioId(req), buildingId);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'balance-history',
    summary: 'get monthly balance history and yearly income/expense breakdown for a building',
    roles: ['admin', 'staff'],
    response: BalanceHistoryResponseDto,
    errors: [404],
  })
  async getBalanceHistory(
    @Req() req: Request,
    @Query() query: BalanceHistoryQueryDto,
  ): Promise<BalanceHistoryResponseDto> {
    return this.transactionsService.getBalanceHistory(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':transactionId',
    summary: 'get transaction detail',
    roles: ['admin', 'staff'],
    params: { transactionId: { type: 'uuid', description: 'transaction id' } },
    response: TransactionResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('transactionId') transactionId: string): Promise<TransactionResponseDto> {
    return this.transactionsService.get(transactionId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':transactionId',
    summary: 'update transaction data',
    roles: ['admin', 'staff'],
    params: { transactionId: { type: 'uuid', description: 'transaction id' } },
    request: UpdateTransactionDto,
    response: TransactionResponseDto,
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('transactionId') transactionId: string,
    @Body() dto: UpdateTransactionDto,
  ): Promise<TransactionResponseDto> {
    return this.transactionsService.update(transactionId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':transactionId/mark-paid',
    summary: 'mark a transaction (supplier invoice) as paid',
    roles: ['admin', 'staff'],
    params: { transactionId: { type: 'uuid', description: 'transaction id' } },
    response: TransactionResponseDto,
    errors: [404],
  })
  async markPaid(@Req() req: Request, @Param('transactionId') transactionId: string): Promise<TransactionResponseDto> {
    return this.transactionsService.markPaid(transactionId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':transactionId',
    summary: 'deactivate a transaction (soft delete)',
    roles: ['admin'],
    params: { transactionId: { type: 'uuid', description: 'transaction id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('transactionId') transactionId: string): Promise<{ message: string }> {
    await this.transactionsService.delete(transactionId, getStudioId(req));
    return { message: 'Transaction deactivated' };
  }
}
