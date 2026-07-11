import { ConflictException } from '@nestjs/common';
import {
  ExpenseDistributionDto,
  ExpenseCategoryBreakdownDto,
  type ApplyBalanceProposalDto,
  type BalanceSheetResponseDto,
} from '@civicozero/shared';
import type { PrismaService } from '../prisma/prisma.service';
import { mapToResponse } from './balance-sheets.mappers';
import { collectMillesimiByCondomino, collectPaidByCondomino } from './balance-sheets.distribution.helpers';

const INCLUDE_LINES = {
  lines: { include: { supplier: { select: { id: true, company: true } } } },
} as const;

export async function applyProposalToBalanceSheet(
  prisma: PrismaService,
  userId: string,
  dto: ApplyBalanceProposalDto,
): Promise<BalanceSheetResponseDto> {
  const existing = await prisma.client.balanceSheet.findUnique({
    where: { buildingId_year_type: { buildingId: dto.buildingId, year: dto.year, type: 'consuntivo' } },
    include: INCLUDE_LINES,
  });
  if (!existing) {
    const bs = await prisma.client.balanceSheet.create({
      data: {
        buildingId: dto.buildingId,
        year: dto.year,
        type: 'consuntivo',
        total: dto.amount,
        uploadedBy: userId,
        lines: { create: [{ category: dto.category, amount: dto.amount, supplierId: dto.supplierId }] },
      },
      include: INCLUDE_LINES,
    });
    return mapToResponse(bs);
  }
  if (existing.lockedAt) {
    throw new ConflictException('BALANCE_SHEET_LOCKED');
  }
  const matchingLine = existing.lines.find(
    (l) => l.category === dto.category && (l.supplierId ?? null) === (dto.supplierId ?? null),
  );
  if (matchingLine) {
    const newLineAmount = Number(matchingLine.amount) + dto.amount;
    await prisma.client.balanceSheetLine.update({
      where: { id: matchingLine.id },
      data: { amount: newLineAmount },
    });
  } else {
    await prisma.client.balanceSheetLine.create({
      data: {
        balanceSheetId: existing.id,
        category: dto.category,
        amount: dto.amount,
        supplierId: dto.supplierId,
      },
    });
  }
  const newTotal = Number(existing.total) + dto.amount;
  const updated = await prisma.client.balanceSheet.update({
    where: { id: existing.id },
    data: { total: newTotal },
    include: INCLUDE_LINES,
  });
  return mapToResponse(updated);
}

export async function computeExpenseDistribution(
  prisma: PrismaService,
  buildingId: string,
  year: number,
): Promise<ExpenseDistributionDto[]> {
  const consuntivo = await prisma.client.balanceSheet.findUnique({
    where: { buildingId_year_type: { buildingId, year, type: 'consuntivo' } },
    include: INCLUDE_LINES,
  });
  if (!consuntivo) {
    return [];
  }
  const totalExpenses = Number(consuntivo.total);
  const condominoMap = await collectMillesimiByCondomino(prisma, buildingId);
  const totalMillesimi = Array.from(condominoMap.values()).reduce((s, v) => s + v.millesimi, 0);
  if (totalMillesimi === 0) {
    return [];
  }
  const paidByCondomino = await collectPaidByCondomino(prisma, buildingId, year);
  const categories = consuntivo.lines.map((l) => ({ category: l.category, amount: Number(l.amount) }));
  return Array.from(condominoMap.entries()).map(([condominoId, { name, millesimi }]) => {
    const share = millesimi / totalMillesimi;
    const totalDue = Math.round(totalExpenses * share * 100) / 100;
    const totalPaid = paidByCondomino.get(condominoId) ?? 0;
    const dto = new ExpenseDistributionDto();
    dto.condominoId = condominoId;
    dto.condominoName = name;
    dto.millesimi = millesimi;
    dto.totalDue = totalDue;
    dto.totalPaid = totalPaid;
    dto.totalUnpaid = Math.max(0, Math.round((totalDue - totalPaid) * 100) / 100);
    dto.categories = categories.map((c) => {
      const cat = new ExpenseCategoryBreakdownDto();
      cat.category = c.category;
      cat.amount = Math.round(c.amount * share * 100) / 100;
      return cat;
    });
    return dto;
  });
}
