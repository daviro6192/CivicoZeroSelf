import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import {
  QUARTERS,
  Quarter,
  RATE_STATUSES,
  RateStatus,
  BALANCE_SHEET_TYPES,
  BalanceSheetType,
  ANNUAL_REPORT_STATUSES,
  AnnualReportStatus,
} from '../../types/enums';

// --- Rate Response ---

export class RateResponseDto {
  @FieldDefine({ description: 'rate id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'unit id', format: 'uuid' })
  unitId: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'unit label', example: '12A' })
  unitNumber: string;

  @FieldDefine({ description: 'millesimi', type: 'float', example: 45.5 })
  millesimi: number;

  @FieldDefine({ description: 'comma-separated names of non-tenant titolari', example: 'Mario Rossi, Luigia Verdi' })
  titolariNames: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'quarter', values: QUARTERS })
  quarter: Quarter;

  @FieldDefine({ description: 'total amount due', type: 'float', example: 450.0 })
  amount: number;

  @FieldDefine({ description: 'amount already paid', type: 'float', example: 200.0 })
  paidAmount: number;

  @FieldDefine({ description: 'late interest accumulated', type: 'float', example: 3.5 })
  lateInterestAmount: number;

  @FieldDefine({ description: 'payment due date', type: 'date', example: '2026-03-31' })
  dueDate: string;

  @FieldDefine({ description: 'payment status', values: RATE_STATUSES })
  status: RateStatus;

  @FieldDefine({ description: 'date of last payment', type: 'date', required: false })
  paidDate?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Rate Query ---

export class ListRatesQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by year', type: 'number', required: false, example: 2026 })
  year?: number;

  @FieldDefine({ description: 'filter by quarter', values: QUARTERS, required: false })
  quarter?: Quarter;

  @FieldDefine({ description: 'filter by status', values: RATE_STATUSES, required: false })
  status?: RateStatus;

  @FieldDefine({ description: 'filter by unit id', format: 'uuid', required: false })
  unitId?: string;

  @FieldDefine({
    description: 'filter by condomino id (rates of units where this condomino is non-tenant)',
    format: 'uuid',
    required: false,
  })
  condominoId?: string;
}

// --- Generate Rates ---

export class GenerateRatesDto {
  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'quarter', values: QUARTERS })
  quarter: Quarter;
}

// --- Balance Sheet Query ---

export class ListBalanceSheetsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by year', type: 'number', required: false, example: 2026 })
  year?: number;

  @FieldDefine({ description: 'filter by type', values: BALANCE_SHEET_TYPES, required: false })
  type?: BalanceSheetType;
}

// --- Pay Rate ---

export class PayRateDto {
  @FieldDefine({ description: 'payment amount', type: 'float', min: 0.01, example: 200.0 })
  amount: number;

  @FieldDefine({ description: 'payment date', type: 'date', required: false, example: '2026-03-15' })
  paidDate?: string;
}

// --- Balance Sheet Line Input ---

export class BalanceSheetLineInputDto {
  @FieldDefine({ description: 'expense category', minLength: 1, example: 'pulizie' })
  category: string;

  @FieldDefine({ description: 'amount', type: 'float', min: 0, example: 3200.0 })
  amount: number;

  @FieldDefine({ description: 'notes', required: false })
  notes?: string;

  @FieldDefine({ description: 'optional supplier id', format: 'uuid', required: false })
  supplierId?: string;
}

// --- Create Balance Sheet ---

export class CreateBalanceSheetDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'balance sheet type', values: BALANCE_SHEET_TYPES })
  type: BalanceSheetType;

  @FieldDefine({ description: 'line items', type: [BalanceSheetLineInputDto] })
  lines: BalanceSheetLineInputDto[];
}

// --- Update Balance Sheet ---

export class UpdateBalanceSheetDto {
  @FieldDefine({ description: 'line items', type: [BalanceSheetLineInputDto], required: false })
  lines?: BalanceSheetLineInputDto[];
}

// --- Lock Balance Sheet ---

export class LockBalanceSheetDto {
  @FieldDefine({
    description: 'reason for locking (e.g. approvato in assemblea del DD/MM/YYYY)',
    maxLength: 200,
    required: false,
  })
  reason?: string;
}

export { BalanceSheetLineDto, BalanceSheetResponseDto } from './balance-sheet';

// --- Expense Category Breakdown ---

export class ExpenseCategoryBreakdownDto {
  @FieldDefine({ description: 'category name', example: 'pulizie' })
  category: string;

  @FieldDefine({ description: 'amount for this category', type: 'float', example: 320.0 })
  amount: number;
}

// --- Expense Distribution ---

export class ExpenseDistributionDto {
  @FieldDefine({ description: 'condomino id', format: 'uuid' })
  condominoId: string;

  @FieldDefine({ description: 'condomino display name', example: 'Mario Bianchi' })
  condominoName: string;

  @FieldDefine({ description: 'millesimi share', type: 'float', example: 45.5 })
  millesimi: number;

  @FieldDefine({ description: 'total amount due', type: 'float', example: 2184.0 })
  totalDue: number;

  @FieldDefine({ description: 'amount paid', type: 'float', example: 1500.0 })
  totalPaid: number;

  @FieldDefine({ description: 'amount unpaid', type: 'float', example: 684.0 })
  totalUnpaid: number;

  @FieldDefine({ description: 'breakdown by category', type: [ExpenseCategoryBreakdownDto], required: false })
  categories?: ExpenseCategoryBreakdownDto[];
}

// --- Budget Comparison ---

export class BudgetComparisonQueryDto {
  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;
}

export class BudgetComparisonSupplierRefDto {
  @FieldDefine({ description: 'supplier id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'supplier company name', example: 'Pulizie Bianchi SRL' })
  name: string;
}

export class BudgetComparisonLineDto {
  @FieldDefine({ description: 'expense category', example: 'pulizie' })
  category: string;

  @FieldDefine({ description: 'budgeted amount (preventivo)', type: 'float', example: 5000.0 })
  budgeted: number;

  @FieldDefine({ description: 'actual amount (consuntivo)', type: 'float', example: 5200.0 })
  actual: number;

  @FieldDefine({ description: 'actual minus budgeted', type: 'float', example: 200.0 })
  difference: number;

  @FieldDefine({
    description: 'suppliers linked to lines of this category (across preventivo and consuntivo)',
    type: [BudgetComparisonSupplierRefDto],
  })
  suppliers: BudgetComparisonSupplierRefDto[];
}

export class BudgetComparisonResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'total budgeted amount', type: 'float', example: 45000.0 })
  totalBudgeted: number;

  @FieldDefine({ description: 'total actual amount', type: 'float', example: 43200.0 })
  totalActual: number;

  @FieldDefine({ description: 'total difference (actual - budgeted)', type: 'float', example: -1800.0 })
  totalDifference: number;

  @FieldDefine({ description: 'line items grouped by category', type: [BudgetComparisonLineDto] })
  lines: BudgetComparisonLineDto[];
}

// --- Annual Report ---

export class GenerateAnnualReportDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;
}

export class AnnualReportExpenseCategoryInputDto {
  @FieldDefine({ description: 'expense category', minLength: 1, example: 'pulizie' })
  category: string;

  @FieldDefine({ description: 'amount', type: 'float', min: 0, example: 3200.0 })
  amount: number;
}

export class UpdateAnnualReportDto {
  @FieldDefine({ description: 'explanatory notes (nota sintetica)', required: false, maxLength: 5000 })
  explanatoryNotes?: string;

  @FieldDefine({
    description: 'override expense categories',
    type: [AnnualReportExpenseCategoryInputDto],
    required: false,
  })
  expenseCategories?: AnnualReportExpenseCategoryInputDto[];
}

export class ApproveAnnualReportDto {
  @FieldDefine({ description: 'assembly id that approved the report', format: 'uuid' })
  assemblyId: string;
}

export class ListAnnualReportsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by year', type: 'number', required: false, example: 2026 })
  year?: number;

  @FieldDefine({ description: 'filter by status', values: ANNUAL_REPORT_STATUSES, required: false })
  status?: AnnualReportStatus;
}

export class AnnualReportResponseDto {
  @FieldDefine({ description: 'report id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'report status', values: ANNUAL_REPORT_STATUSES })
  status: AnnualReportStatus;

  @FieldDefine({ description: 'total income', type: 'float', example: 52000.0 })
  totalIncome: number;

  @FieldDefine({ description: 'total expenses', type: 'float', example: 48000.0 })
  totalExpenses: number;

  @FieldDefine({ description: 'balance (income - expenses)', type: 'float', example: 4000.0 })
  balance: number;

  @FieldDefine({ description: 'explanatory notes (nota sintetica)', required: false })
  explanatoryNotes?: string;

  @FieldDefine({ description: 'ai summary text', required: false })
  aiSummary?: string;

  @FieldDefine({ description: 'linked assembly id', format: 'uuid', required: false })
  assemblyId?: string;

  @FieldDefine({ description: 'expenses by category', type: [ExpenseCategoryBreakdownDto], required: false })
  expensesByCategory?: ExpenseCategoryBreakdownDto[];

  @FieldDefine({
    description: 'budget vs actual comparison (only on detail get)',
    type: BudgetComparisonResponseDto,
    required: false,
  })
  budgetComparison?: BudgetComparisonResponseDto;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}
