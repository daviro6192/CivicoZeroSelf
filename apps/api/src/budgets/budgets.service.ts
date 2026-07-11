import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import {
  GetBudgetQueryDto,
  CreateBudgetFromConsuntivoDto,
  UpdateBudgetDto,
  BudgetResponseDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { StatementsService } from '../accounting/statements.service';

const BUDGET_INCLUDE = { lines: { include: { account: { select: { code: true, name: true } } } } } as const;

interface BudgetWithLines {
  id: string;
  buildingId: string;
  fiscalYear: number;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  lines: { id: string; accountId: string; amount: unknown; account: { code: string; name: string } }[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function mapBudget(budget: BudgetWithLines): BudgetResponseDto {
  const lines = budget.lines
    .map((line) => ({
      id: line.id,
      accountId: line.accountId,
      code: line.account.code,
      name: line.account.name,
      amount: Number(line.amount),
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
  return {
    id: budget.id,
    buildingId: budget.buildingId,
    fiscalYear: budget.fiscalYear,
    notes: budget.notes ?? undefined,
    total: round2(lines.reduce((sum, line) => sum + line.amount, 0)),
    lines,
    createdAt: budget.createdAt.toISOString(),
    updatedAt: budget.updatedAt.toISOString(),
  };
}

@Injectable()
export class BudgetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly statements: StatementsService,
  ) {}

  async get(studioId: string, query: GetBudgetQueryDto): Promise<BudgetResponseDto> {
    await this.assertBuildingInStudio(query.buildingId, studioId);
    const budget = await this.prisma.client.budget.findUnique({
      where: { buildingId_fiscalYear: { buildingId: query.buildingId, fiscalYear: query.fiscalYear } },
      include: BUDGET_INCLUDE,
    });
    if (!budget) {
      throw new NotFoundException('BUDGET_NOT_FOUND');
    }
    return mapBudget(budget);
  }

  // Clones the expense lines of the source consuntivo, applying a flat variation.
  async createFromConsuntivo(studioId: string, dto: CreateBudgetFromConsuntivoDto): Promise<BudgetResponseDto> {
    await this.assertBuildingInStudio(dto.buildingId, studioId);
    const existing = await this.prisma.client.budget.findUnique({
      where: { buildingId_fiscalYear: { buildingId: dto.buildingId, fiscalYear: dto.fiscalYear } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('BUDGET_EXISTS');
    }
    const consuntivo = await this.statements.getConsuntivo(studioId, {
      buildingId: dto.buildingId,
      fiscalYear: dto.sourceFiscalYear,
    });
    const factor = 1 + (dto.variationPct ?? 0) / 100;
    const lines = consuntivo.expenseGroups
      .flatMap((group) => group.lines)
      .map((line) => ({ accountId: line.accountId, amount: round2(line.amount * factor) }))
      .filter((line) => line.amount > 0);
    const created = await this.prisma.client.budget.create({
      data: { buildingId: dto.buildingId, fiscalYear: dto.fiscalYear, lines: { create: lines } },
      include: BUDGET_INCLUDE,
    });
    return mapBudget(created);
  }

  // Replaces the budget lines and notes in a single transaction.
  async update(id: string, studioId: string, dto: UpdateBudgetDto): Promise<BudgetResponseDto> {
    const budget = await this.resolve(id, studioId);
    const accountIds = dto.lines.map((line) => line.accountId);
    if (new Set(accountIds).size !== accountIds.length) {
      throw new BadRequestException('DUPLICATE_BUDGET_LINE');
    }
    await this.assertExpenseLeafAccounts(budget.buildingId, accountIds);
    const updated = await this.prisma.client.$transaction(async (tx) => {
      await tx.budgetLine.deleteMany({ where: { budgetId: id } });
      return tx.budget.update({
        where: { id },
        data: {
          notes: dto.notes ?? null,
          lines: { create: dto.lines.map((line) => ({ accountId: line.accountId, amount: line.amount })) },
        },
        include: BUDGET_INCLUDE,
      });
    });
    return mapBudget(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    await this.resolve(id, studioId);
    await this.prisma.client.budget.delete({ where: { id } });
  }

  private async assertExpenseLeafAccounts(buildingId: string, accountIds: string[]): Promise<void> {
    if (accountIds.length === 0) {
      return;
    }
    const accounts = await this.prisma.client.account.findMany({
      where: { id: { in: accountIds }, buildingId, isActive: true, type: 'expense' },
      include: { _count: { select: { children: true } } },
    });
    if (accounts.length !== accountIds.length) {
      throw new BadRequestException('INVALID_BUDGET_ACCOUNT');
    }
    if (accounts.some((account) => account._count.children > 0)) {
      throw new BadRequestException('ACCOUNT_NOT_POSTABLE');
    }
  }

  private async resolve(id: string, studioId: string): Promise<{ id: string; buildingId: string }> {
    const budget = await this.prisma.client.budget.findUnique({
      where: { id },
      include: { building: { select: { studioId: true } } },
    });
    if (!budget || budget.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return budget;
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
  }
}
