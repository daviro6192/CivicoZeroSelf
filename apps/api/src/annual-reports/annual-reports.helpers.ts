import { BudgetComparisonResponseDto, BudgetComparisonLineDto, NON_TENANT_TITOLI } from '@civicozero/shared';
import { Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AnnualReportWithCategories } from './annual-reports.mappers';

export async function buildBudgetComparison(
  prisma: PrismaService,
  report: AnnualReportWithCategories,
): Promise<BudgetComparisonResponseDto | undefined> {
  const preventivo = await prisma.client.balanceSheet.findUnique({
    where: { buildingId_year_type: { buildingId: report.buildingId, year: report.year, type: 'preventivo' } },
    include: { lines: true },
  });
  if (!preventivo) {
    return undefined;
  }

  const actualByCategory = new Map<string, number>();
  for (const cat of report.expenseCategories) {
    actualByCategory.set(cat.category, Number(cat.amount));
  }
  const budgetedByCategory = new Map<string, number>();
  for (const line of preventivo.lines) {
    budgetedByCategory.set(line.category, Number(line.amount));
  }

  const allCats = new Set([...actualByCategory.keys(), ...budgetedByCategory.keys()]);
  const lines = Array.from(allCats).map((category) => {
    const budgeted = budgetedByCategory.get(category) ?? 0;
    const actual = actualByCategory.get(category) ?? 0;
    const l = new BudgetComparisonLineDto();
    Object.assign(l, {
      category,
      budgeted,
      actual,
      difference: Math.round((actual - budgeted) * 100) / 100,
      suppliers: [],
    });
    return l;
  });
  const totalBudgeted = Number(preventivo.total);
  const totalActual = Number(report.totalExpenses);
  const dto = new BudgetComparisonResponseDto();
  Object.assign(dto, {
    buildingId: report.buildingId,
    year: report.year,
    totalBudgeted,
    totalActual,
    totalDifference: Math.round((totalActual - totalBudgeted) * 100) / 100,
    lines,
  });
  return dto;
}

export async function collectMillesimiByCondomino(
  prisma: PrismaService,
  buildingId: string,
): Promise<Map<string, { name: string; millesimi: number }>> {
  const units = await prisma.client.unit.findMany({
    where: { buildingId },
    include: {
      unitCondomini: {
        where: { titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } },
        include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
      },
    },
  });
  const map = new Map<string, { name: string; millesimi: number }>();
  for (const u of units) {
    const ucs = u.unitCondomini;
    if (ucs.length === 0) {
      continue;
    }
    const sharePerOwner = Number(u.millesimi) / ucs.length;
    for (const uc of ucs) {
      const name = `${uc.condomino.user.firstName} ${uc.condomino.user.lastName}`;
      const ex = map.get(uc.condominoId);
      if (ex) {
        ex.millesimi += sharePerOwner;
      } else {
        map.set(uc.condominoId, { name, millesimi: sharePerOwner });
      }
    }
  }
  return map;
}

export async function collectPaidByCondomino(
  prisma: PrismaService,
  buildingId: string,
  year: number,
): Promise<Map<string, number>> {
  const rates = await prisma.client.rate.findMany({
    where: { buildingId, year },
    include: {
      unit: {
        include: {
          unitCondomini: {
            where: { titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } },
            select: { condominoId: true },
          },
        },
      },
    },
  });
  const paid = new Map<string, number>();
  for (const r of rates) {
    const ucs = r.unit.unitCondomini;
    if (ucs.length === 0) {
      continue;
    }
    const sharePaid = Number(r.paidAmount) / ucs.length;
    for (const uc of ucs) {
      paid.set(uc.condominoId, (paid.get(uc.condominoId) ?? 0) + sharePaid);
    }
  }
  return paid;
}
