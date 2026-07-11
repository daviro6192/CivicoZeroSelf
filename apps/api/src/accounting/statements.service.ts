import { Injectable, NotFoundException } from '@nestjs/common';
import {
  StatementQueryDto,
  StatementResponseDto,
  StatementLineDto,
  StatementSectionDto,
  ConsuntivoGroupDto,
  ConsuntivoResponseDto,
  fiscalYearRange,
} from '@civicozero/shared';
import { AccountType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

interface AccountRow {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  parentId: string | null;
  notaIntegrativa: Prisma.JsonValue | null;
}

interface Totals {
  debit: number;
  credit: number;
}

// Natural sign of an account balance: debit-based for assets and expenses,
// credit-based for liabilities, equity and income.
function naturalBalance(type: AccountType, totals: Totals): number {
  const raw = totals.debit - totals.credit;
  return type === 'asset' || type === 'expense' ? raw : -raw;
}

function notaText(nota: Prisma.JsonValue | null): string | undefined {
  if (nota && typeof nota === 'object' && !Array.isArray(nota) && typeof nota.text === 'string') {
    return nota.text;
  }
  return undefined;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function groupFor(
  groups: Map<string, ConsuntivoGroupDto>,
  leaf: AccountRow,
  parent: AccountRow | undefined,
): ConsuntivoGroupDto {
  const key = parent?.id ?? leaf.id;
  const existing = groups.get(key);
  if (existing) {
    return existing;
  }
  const group = { code: parent?.code ?? leaf.code, name: parent?.name ?? leaf.name, total: 0, lines: [] };
  groups.set(key, group);
  return group;
}

// Leaves with a non-zero period amount, grouped under their mastro (parent
// account); a parentless leaf forms its own group.
function buildConsuntivoGroups(
  accounts: AccountRow[],
  leaves: AccountRow[],
  type: AccountType,
  sums: Map<string, Totals>,
): ConsuntivoGroupDto[] {
  const byId = new Map(accounts.map((account) => [account.id, account]));
  const groups = new Map<string, ConsuntivoGroupDto>();
  for (const leaf of leaves.filter((account) => account.type === type)) {
    const amount = round2(naturalBalance(type, sums.get(leaf.id) ?? { debit: 0, credit: 0 }));
    if (amount === 0) {
      continue;
    }
    const group = groupFor(groups, leaf, leaf.parentId ? byId.get(leaf.parentId) : undefined);
    group.lines.push({ accountId: leaf.id, code: leaf.code, name: leaf.name, amount });
    group.total = round2(group.total + amount);
  }
  return [...groups.values()].sort((a, b) => a.code.localeCompare(b.code));
}

@Injectable()
export class StatementsService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatement(studioId: string, query: StatementQueryDto): Promise<StatementResponseDto> {
    const building = await this.resolveBuilding(query.buildingId, studioId);
    const { start, end } = fiscalYearRange(query.fiscalYear, building.fiscalYearStartMonth);

    const [accounts, cumulativeSums, periodSums] = await Promise.all([
      this.prisma.client.account.findMany({
        where: { buildingId: query.buildingId, isActive: true },
        select: { id: true, code: true, name: true, type: true, parentId: true, notaIntegrativa: true },
        orderBy: { code: 'asc' },
      }),
      this.sumLines(query.buildingId, { lt: end }),
      this.sumLines(query.buildingId, { gte: start, lt: end }),
    ]);

    const leafAccounts = this.leavesOf(accounts);

    const dto = new StatementResponseDto();
    dto.buildingId = query.buildingId;
    dto.fiscalYear = query.fiscalYear;
    dto.periodStart = start.toISOString().slice(0, 10);
    dto.periodEnd = end.toISOString().slice(0, 10);

    const assets = this.buildSection(leafAccounts, 'asset', cumulativeSums);
    const liabilities = this.buildSection(leafAccounts, 'liability', cumulativeSums);
    const equity = this.buildSection(leafAccounts, 'equity', cumulativeSums);
    const cumulativeIncome = this.sectionTotal(leafAccounts, 'income', cumulativeSums);
    const cumulativeExpenses = this.sectionTotal(leafAccounts, 'expense', cumulativeSums);
    const cumulativeResult = round2(cumulativeIncome - cumulativeExpenses);
    dto.statoPatrimoniale = {
      assets,
      liabilities,
      equity,
      cumulativeResult,
      balanced: round2(assets.total - liabilities.total - equity.total - cumulativeResult) === 0,
    };

    const income = this.buildSection(leafAccounts, 'income', periodSums);
    const expenses = this.buildSection(leafAccounts, 'expense', periodSums);
    dto.contoEconomico = {
      income,
      expenses,
      result: round2(income.total - expenses.total),
    };

    return dto;
  }

  // Consuntivo of the fiscal year, derived from the ledger and grouped by mastro.
  async getConsuntivo(studioId: string, query: StatementQueryDto): Promise<ConsuntivoResponseDto> {
    const building = await this.resolveBuilding(query.buildingId, studioId);
    const { start, end } = fiscalYearRange(query.fiscalYear, building.fiscalYearStartMonth);
    const [accounts, periodSums, withholding] = await Promise.all([
      this.prisma.client.account.findMany({
        where: { buildingId: query.buildingId, isActive: true },
        select: { id: true, code: true, name: true, type: true, parentId: true, notaIntegrativa: true },
        orderBy: { code: 'asc' },
      }),
      this.sumLines(query.buildingId, { gte: start, lt: end }),
      this.prisma.client.withholdingDebt.aggregate({
        _sum: { amount: true },
        where: { buildingId: query.buildingId, fiscalYear: query.fiscalYear },
      }),
    ]);
    const leaves = this.leavesOf(accounts);
    const incomeGroups = buildConsuntivoGroups(accounts, leaves, 'income', periodSums);
    const expenseGroups = buildConsuntivoGroups(accounts, leaves, 'expense', periodSums);
    const totalIncome = round2(incomeGroups.reduce((sum, group) => sum + group.total, 0));
    const totalExpenses = round2(expenseGroups.reduce((sum, group) => sum + group.total, 0));
    return {
      buildingId: query.buildingId,
      fiscalYear: query.fiscalYear,
      periodStart: start.toISOString().slice(0, 10),
      periodEnd: end.toISOString().slice(0, 10),
      incomeGroups,
      expenseGroups,
      totalIncome,
      totalExpenses,
      result: round2(totalIncome - totalExpenses),
      totalWithholding: Number(withholding._sum.amount ?? 0),
    };
  }

  private async sumLines(buildingId: string, dateFilter: { gte?: Date; lt: Date }): Promise<Map<string, Totals>> {
    const grouped = await this.prisma.client.journalLine.groupBy({
      by: ['accountId'],
      _sum: { debit: true, credit: true },
      where: { journalEntry: { buildingId, date: dateFilter } },
    });
    const sums = new Map<string, Totals>();
    for (const row of grouped) {
      sums.set(row.accountId, {
        debit: Number(row._sum.debit ?? 0),
        credit: Number(row._sum.credit ?? 0),
      });
    }
    return sums;
  }

  private leavesOf(accounts: AccountRow[]): AccountRow[] {
    const parentIds = new Set(accounts.map((account) => account.parentId).filter(Boolean));
    return accounts.filter((account) => !parentIds.has(account.id));
  }

  private buildSection(leaves: AccountRow[], type: AccountType, sums: Map<string, Totals>): StatementSectionDto {
    const lines: StatementLineDto[] = leaves
      .filter((account) => account.type === type)
      .map((account) => ({
        accountId: account.id,
        code: account.code,
        name: account.name,
        parentId: account.parentId ?? undefined,
        amount: round2(naturalBalance(type, sums.get(account.id) ?? { debit: 0, credit: 0 })),
        notaIntegrativa: notaText(account.notaIntegrativa),
      }));
    return {
      total: round2(lines.reduce((sum, line) => sum + line.amount, 0)),
      lines,
    };
  }

  private sectionTotal(leaves: AccountRow[], type: AccountType, sums: Map<string, Totals>): number {
    return this.buildSection(leaves, type, sums).total;
  }

  private async resolveBuilding(
    buildingId: string,
    studioId: string,
  ): Promise<{ id: string; fiscalYearStartMonth: number }> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return building;
  }
}
