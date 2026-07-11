import { Prisma } from '@prisma/client';
import { AnnualReportResponseDto, BudgetComparisonResponseDto, ExpenseCategoryBreakdownDto } from '@civicozero/shared';

export type AnnualReportWithCategories = Prisma.AnnualReportGetPayload<{
  include: { expenseCategories: true };
}>;

export type AnnualReportWithStudio = AnnualReportWithCategories & {
  building: { studioId: string };
};

export interface PdfExportData {
  building: { name: string; address: string; city: string; cap: string };
  report: {
    year: number;
    status: string;
    totalIncome: number;
    totalExpenses: number;
    balance: number;
    explanatoryNotes?: string;
    expenseCategories: { category: string; amount: number }[];
    budgetComparison?: {
      lines: { category: string; budgeted: number; actual: number; difference: number }[];
      totalBudgeted: number;
      totalActual: number;
      totalDifference: number;
    };
  };
}

type ReportWithBuilding = AnnualReportWithCategories & {
  building: { name: string; address: string; city: string; cap: string; studioId: string };
};

export function mapToPdfExport(raw: ReportWithBuilding, comparison?: BudgetComparisonResponseDto): PdfExportData {
  const b = raw.building;
  return {
    building: { name: b.name, address: b.address, city: b.city, cap: b.cap },
    report: {
      year: raw.year,
      status: raw.status,
      totalIncome: Number(raw.totalIncome),
      totalExpenses: Number(raw.totalExpenses),
      balance: Number(raw.balance),
      explanatoryNotes: raw.explanatoryNotes ?? undefined,
      expenseCategories: raw.expenseCategories.map((c) => ({
        category: c.category,
        amount: Number(c.amount),
      })),
      budgetComparison: comparison
        ? {
            lines: comparison.lines,
            totalBudgeted: comparison.totalBudgeted,
            totalActual: comparison.totalActual,
            totalDifference: comparison.totalDifference,
          }
        : undefined,
    },
  };
}

export function mapToResponse(
  report: AnnualReportWithCategories,
  budgetComparison?: BudgetComparisonResponseDto,
): AnnualReportResponseDto {
  const dto = new AnnualReportResponseDto();
  dto.id = report.id;
  dto.buildingId = report.buildingId;
  dto.year = report.year;
  dto.status = report.status;
  dto.totalIncome = Number(report.totalIncome);
  dto.totalExpenses = Number(report.totalExpenses);
  dto.balance = Number(report.balance);
  dto.explanatoryNotes = report.explanatoryNotes ?? undefined;
  dto.aiSummary = report.aiSummary ?? undefined;
  dto.assemblyId = report.assemblyId ?? undefined;
  dto.expensesByCategory = report.expenseCategories.map((c) => {
    const cat = new ExpenseCategoryBreakdownDto();
    cat.category = c.category;
    cat.amount = Number(c.amount);
    return cat;
  });
  if (budgetComparison) {
    dto.budgetComparison = budgetComparison;
  }
  dto.createdAt = report.createdAt.toISOString();
  return dto;
}
