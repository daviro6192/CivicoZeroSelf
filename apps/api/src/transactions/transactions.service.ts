import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CreateTransactionDto,
  UpdateTransactionDto,
  TransactionResponseDto,
  CreateTransactionResponseDto,
  ListTransactionsQueryDto,
  CashBalanceResponseDto,
  ReserveFundStatusResponseDto,
  BalanceHistoryQueryDto,
  BalanceHistoryResponseDto,
  BulkCreateTransactionsDto,
  BulkCreateTransactionsResponseDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  computeFiscalYear,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionWithRelations, mapToResponse } from './transactions.mappers';
import { processBulkCreate } from './transactions-bulk.helpers';
import { buildListWhere } from './transactions.query.helpers';
import {
  computeHistoryRangeStart,
  aggregateTransactions,
  buildHistory,
  buildYearlyBreakdown,
} from './balance-history.helpers';
import { computeBalanceProposal, computeBulkBalanceProposals } from './balance-proposal.helpers';
import { attachDocumentsToTransaction } from './transactions-attachments.helpers';
import { buildUpdateFields, recalculateVat } from './transactions-update.helpers';

const TRANSACTION_INCLUDE = {
  building: { select: { id: true, name: true, studioId: true } },
  supplier: { select: { id: true, company: true } },
  attachments: { select: { documentId: true } },
} as const;

function sumReserveFundLines(lines: { category: string; amount: { toString(): string } | number }[]): number {
  return lines.filter((l) => /fondo[\s_]riserva/i.test(l.category)).reduce((s, l) => s + Number(l.amount), 0);
}

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(studioId: string, query: ListTransactionsQueryDto): Promise<PaginatedResponseDto<TransactionResponseDto>> {
    const where = buildListWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.transaction.findMany({ where, include: TRANSACTION_INCLUDE, ...paginateQuery(query) }),
      this.prisma.client.transaction.count({ where }),
    ]);
    const data = items.map((t) => mapToResponse(t));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<TransactionResponseDto>;
  }

  async get(id: string, studioId: string): Promise<TransactionResponseDto> {
    const tx = await this.resolveTransaction(id, studioId);
    return mapToResponse(tx);
  }

  async createBulk(studioId: string, dto: BulkCreateTransactionsDto): Promise<BulkCreateTransactionsResponseDto> {
    await this.resolveBuilding(dto.buildingId, studioId);
    const result = await processBulkCreate(this.prisma, dto.buildingId, dto.items);
    result.balanceProposals = await computeBulkBalanceProposals(
      this.prisma,
      dto.buildingId,
      dto.items.map((it) => ({
        buildingId: dto.buildingId,
        date: new Date(it.date),
        category: it.category ?? '',
        amount: it.amount,
        type: it.type,
      })),
    );
    return result;
  }

  async create(studioId: string, userId: string, dto: CreateTransactionDto): Promise<CreateTransactionResponseDto> {
    await this.resolveBuilding(dto.buildingId, studioId);

    const vatAmount =
      dto.netAmount !== undefined && dto.vatRate !== undefined ? (dto.netAmount * dto.vatRate) / 100 : undefined;

    if (!dto.forceCreate) {
      const duplicates = await this.findDuplicates(dto.buildingId, dto.date, dto.amount, dto.description);
      if (duplicates.length > 0) {
        const response = new CreateTransactionResponseDto();
        response.warning = 'Potential duplicate transactions found with same date, amount and description';
        response.duplicates = duplicates.map((d) => mapToResponse(d));
        return response;
      }
    }

    const date = new Date(dto.date);
    const fiscalYear = await this.resolveFiscalYear(dto.buildingId, date, dto.fiscalYear);
    const tx = await this.prisma.client.transaction.create({
      data: {
        date,
        description: dto.description,
        amount: dto.amount,
        type: dto.type,
        category: dto.category,
        source: dto.source,
        buildingId: dto.buildingId,
        supplierId: dto.supplierId,
        condominoId: dto.condominoId,
        maintenanceId: dto.maintenanceId,
        rateId: dto.rateId,
        netAmount: dto.netAmount,
        vatRate: dto.vatRate,
        vatAmount,
        paymentDueDate: dto.paymentDueDate ? new Date(dto.paymentDueDate) : null,
        fiscalYear,
      },
      include: TRANSACTION_INCLUDE,
    });

    if (dto.attachmentIds && dto.attachmentIds.length > 0) {
      await attachDocumentsToTransaction(this.prisma, {
        transactionId: tx.id,
        buildingId: dto.buildingId,
        documentIds: dto.attachmentIds,
        userId,
      });
    }

    const response = new CreateTransactionResponseDto();
    response.transaction = mapToResponse(tx);
    response.balanceProposal = await computeBalanceProposal(this.prisma, {
      buildingId: dto.buildingId,
      date: new Date(dto.date),
      category: dto.category,
      amount: dto.amount,
      supplierId: dto.supplierId,
      type: dto.type,
    });
    return response;
  }

  async update(id: string, studioId: string, dto: UpdateTransactionDto): Promise<TransactionResponseDto> {
    await this.resolveTransaction(id, studioId);
    const fields = buildUpdateFields(dto);
    await recalculateVat(this.prisma, id, dto, fields);

    const updated = await this.prisma.client.transaction.update({
      where: { id },
      data: fields,
      include: TRANSACTION_INCLUDE,
    });
    return mapToResponse(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    await this.resolveTransaction(id, studioId);
    await this.prisma.client.transaction.update({ where: { id }, data: { isActive: false } });
  }

  // Cash balance is always derived from active transactions so that a deletion
  // (soft delete sets isActive=false) is reflected immediately. There is no
  // denormalized running balance to keep in sync.
  private async computeCashBalance(buildingId: string): Promise<{ income: number; expenses: number; balance: number }> {
    const [income, expenses] = await Promise.all([
      this.prisma.client.transaction.aggregate({
        where: { buildingId, type: 'entrata', isActive: true },
        _sum: { amount: true },
      }),
      this.prisma.client.transaction.aggregate({
        where: { buildingId, type: 'uscita', isActive: true },
        _sum: { amount: true },
      }),
    ]);
    const totalIncome = Number(income._sum.amount ?? 0);
    const totalExpenses = Number(expenses._sum.amount ?? 0);
    return { income: totalIncome, expenses: totalExpenses, balance: totalIncome - totalExpenses };
  }

  async getBalance(studioId: string, buildingId: string): Promise<CashBalanceResponseDto> {
    await this.resolveBuilding(buildingId, studioId);

    const [cash, pendingRates] = await Promise.all([
      this.computeCashBalance(buildingId),
      this.prisma.client.rate.aggregate({
        where: { buildingId, status: { in: ['unpaid', 'partially_paid', 'due_soon'] } },
        _sum: { amount: true, paidAmount: true },
      }),
    ]);

    const pendingRatesAmount = Number(pendingRates._sum.amount ?? 0) - Number(pendingRates._sum.paidAmount ?? 0);

    const dto = new CashBalanceResponseDto();
    dto.buildingId = buildingId;
    dto.totalIncome = cash.income;
    dto.totalExpenses = cash.expenses;
    dto.balance = cash.balance;
    dto.pendingRatesAmount = Math.max(0, pendingRatesAmount);
    return dto;
  }

  async getBalanceHistory(studioId: string, query: BalanceHistoryQueryDto): Promise<BalanceHistoryResponseDto> {
    const building = await this.prisma.client.building.findUnique({ where: { id: query.buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    const months = query.months ?? 12;
    const years = query.years ?? 2;
    const now = new Date();
    const currentYear = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth() + 1;

    const queryStart = computeHistoryRangeStart(currentYear, currentMonth, months, years);
    const [cash, txs] = await Promise.all([
      this.computeCashBalance(query.buildingId),
      this.prisma.client.transaction.findMany({
        where: { buildingId: query.buildingId, date: { gte: queryStart }, isActive: true },
        select: { date: true, amount: true, type: true },
      }),
    ]);

    const { monthlyDelta, yearlyTotals } = aggregateTransactions(txs);
    const history = buildHistory({
      currentBalance: cash.balance,
      months,
      currentYear,
      currentMonth,
      monthlyDelta,
    });
    const breakdown = buildYearlyBreakdown(years, currentYear, yearlyTotals);

    const dto = new BalanceHistoryResponseDto();
    dto.buildingId = query.buildingId;
    dto.history = history;
    dto.breakdown = breakdown;
    return dto;
  }

  async getReserveFundStatus(studioId: string, buildingId: string): Promise<ReserveFundStatusResponseDto> {
    await this.resolveBuilding(buildingId, studioId);
    const balance = await this.getBalance(studioId, buildingId);
    const lastConsuntivo = await this.prisma.client.balanceSheet.findFirst({
      where: { buildingId, type: 'consuntivo', lockedAt: { not: null } },
      orderBy: { year: 'desc' },
      include: { lines: true },
    });
    const dto = new ReserveFundStatusResponseDto();
    dto.buildingId = buildingId;
    dto.balance = balance.balance;
    dto.reserveFundActual = sumReserveFundLines(lastConsuntivo?.lines ?? []);
    if (!lastConsuntivo) {
      dto.reserveFundMinimum = 0;
      dto.isCompliant = true;
      return dto;
    }
    dto.reserveFundMinimum = Number(lastConsuntivo.total) * 0.05;
    dto.isCompliant = dto.reserveFundActual >= dto.reserveFundMinimum;
    dto.lastConsuntivoYear = lastConsuntivo.year;
    return dto;
  }

  async findDuplicates(
    buildingId: string,
    date: string,
    amount: number,
    description: string,
  ): Promise<TransactionWithRelations[]> {
    return this.prisma.client.transaction.findMany({
      where: {
        buildingId,
        date: new Date(date),
        amount,
        description,
        isActive: true,
      },
      include: TRANSACTION_INCLUDE,
    });
  }

  private async resolveTransaction(id: string, studioId: string): Promise<TransactionWithRelations> {
    const tx = await this.prisma.client.transaction.findUnique({
      where: { id },
      include: TRANSACTION_INCLUDE,
    });
    if (!tx || tx.building.studioId !== studioId || !tx.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return tx as TransactionWithRelations;
  }

  private async resolveBuilding(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private async resolveFiscalYear(buildingId: string, date: Date, override?: number): Promise<number> {
    if (override !== undefined) {
      return override;
    }
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      select: { fiscalYearStartMonth: true },
    });
    return computeFiscalYear(date, building?.fiscalYearStartMonth ?? 1);
  }

  async markPaid(id: string, studioId: string): Promise<TransactionResponseDto> {
    await this.resolveTransaction(id, studioId);
    const updated = await this.prisma.client.transaction.update({
      where: { id },
      data: { paidAt: new Date() },
      include: TRANSACTION_INCLUDE,
    });
    return mapToResponse(updated);
  }
}
