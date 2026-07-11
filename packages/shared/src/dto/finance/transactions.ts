import { FieldDefine } from '../../decorators';
import { TRANSACTION_TYPES, TransactionType, TRANSACTION_SOURCES, TransactionSource } from '../../types/enums';
import { TransactionResponseDto } from './index';

// --- Transaction Update ---

export class UpdateTransactionDto {
  @FieldDefine({ description: 'transaction date', type: 'date', required: false, example: '2026-03-15' })
  date?: string;

  @FieldDefine({ description: 'transaction description', minLength: 2, maxLength: 500, required: false })
  description?: string;

  @FieldDefine({ description: 'gross amount (total)', type: 'float', min: 0.01, required: false })
  amount?: number;

  @FieldDefine({ description: 'transaction type', values: TRANSACTION_TYPES, required: false })
  type?: TransactionType;

  @FieldDefine({ description: 'expense/income category', required: false })
  category?: string;

  @FieldDefine({ description: 'transaction source', values: TRANSACTION_SOURCES, required: false })
  source?: TransactionSource;

  @FieldDefine({ description: 'linked supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'linked condomino id', format: 'uuid', required: false })
  condominoId?: string;

  @FieldDefine({ description: 'linked maintenance id', format: 'uuid', required: false })
  maintenanceId?: string;

  @FieldDefine({ description: 'linked rate id', format: 'uuid', required: false })
  rateId?: string;

  @FieldDefine({ description: 'net amount before vat', type: 'float', required: false })
  netAmount?: number;

  @FieldDefine({ description: 'vat rate percentage', type: 'float', required: false })
  vatRate?: number;

  @FieldDefine({ description: 'payment due date (only for uscita)', type: 'date', required: false })
  paymentDueDate?: string;

  @FieldDefine({ description: 'mark as paid: when the transaction was paid (ISO datetime)', required: false })
  paidAt?: string;

  @FieldDefine({
    description: 'fiscal year of competence (overrides the default derived from date)',
    type: 'number',
    required: false,
    example: 2026,
  })
  fiscalYear?: number;
}

// --- Balance Sheet Proposal (linked to a transaction) ---

export class BalanceSheetLineProposalDto {
  @FieldDefine({ description: 'expense category', example: 'elettricita' })
  category: string;

  @FieldDefine({ description: 'amount to add to the consuntivo line', type: 'float', example: 520.0 })
  amount: number;

  @FieldDefine({ description: 'fiscal year of the target consuntivo', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'building id of the target consuntivo', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'optional supplier id linked to the line', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'supplier company name (denormalized for display)', required: false })
  supplierName?: string;

  @FieldDefine({
    description: 'existing line amount in the consuntivo (null if line does not exist yet)',
    type: 'float',
    required: false,
  })
  existingAmount?: number;
}

// --- Transaction Create Response (with dedup warning) ---

export class CreateTransactionResponseDto {
  @FieldDefine({ description: 'created transaction (null if duplicate warning)', required: false })
  transaction?: TransactionResponseDto;

  @FieldDefine({ description: 'duplicate warning message', required: false })
  warning?: string;

  @FieldDefine({
    description: 'potential duplicate transactions found',
    type: [TransactionResponseDto],
    required: false,
  })
  duplicates?: TransactionResponseDto[];

  @FieldDefine({
    description: 'optional proposal to add the transaction amount to the consuntivo of the matching year',
    required: false,
  })
  balanceProposal?: BalanceSheetLineProposalDto;
}

// --- Apply Balance Proposal ---

export class ApplyBalanceProposalDto {
  @FieldDefine({ description: 'building id of the target consuntivo', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year of the target consuntivo', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'expense category', minLength: 1, example: 'elettricita' })
  category: string;

  @FieldDefine({ description: 'amount to add (sums to existing line if present)', type: 'float', min: 0 })
  amount: number;

  @FieldDefine({ description: 'optional supplier id', format: 'uuid', required: false })
  supplierId?: string;
}

// --- Cash Balance ---

export class CashBalanceResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'total income (sum of entrata)', type: 'float', example: 52000.0 })
  totalIncome: number;

  @FieldDefine({ description: 'total expenses (sum of uscita)', type: 'float', example: 48000.0 })
  totalExpenses: number;

  @FieldDefine({ description: 'balance (income - expenses)', type: 'float', example: 4000.0 })
  balance: number;

  @FieldDefine({
    description: 'sum of unpaid rate amounts for this building (amount - paidAmount)',
    type: 'float',
    example: 3500.0,
  })
  pendingRatesAmount: number;
}

// --- Reserve Fund Status ---

export class ReserveFundStatusResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'current cash balance', type: 'float', example: 4000.0 })
  balance: number;

  @FieldDefine({ description: 'minimum reserve fund required (5% of last consuntivo)', type: 'float', example: 2400.0 })
  reserveFundMinimum: number;

  @FieldDefine({ description: 'actual reserve fund (equals balance)', type: 'float', example: 4000.0 })
  reserveFundActual: number;

  @FieldDefine({ description: 'whether reserve fund meets minimum requirement', type: 'boolean' })
  isCompliant: boolean;

  @FieldDefine({ description: 'year of last consuntivo used for calculation', type: 'number', required: false })
  lastConsuntivoYear?: number;
}

// --- Balance History Query ---

export class BalanceHistoryQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({
    description: 'number of months of history to return',
    type: 'number',
    min: 1,
    max: 60,
    required: false,
    example: 12,
  })
  months?: number;

  @FieldDefine({
    description: 'number of years for income/expense breakdown',
    type: 'number',
    min: 1,
    max: 10,
    required: false,
    example: 2,
  })
  years?: number;
}

// --- Balance History Entry ---

export class BalanceHistoryEntryDto {
  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'month number (1-12)', type: 'number', min: 1, max: 12, example: 3 })
  month: number;

  @FieldDefine({ description: 'cash balance at end of month', type: 'float', example: 15420.0 })
  value: number;
}

// --- Yearly Breakdown ---

export class YearlyBreakdownDto {
  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'total income for the year', type: 'float', example: 52000.0 })
  income: number;

  @FieldDefine({ description: 'total expenses for the year', type: 'float', example: 48000.0 })
  expenses: number;
}

// --- Balance History Response ---

export class BalanceHistoryResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({
    description: 'monthly balance history ordered from oldest to newest',
    type: [BalanceHistoryEntryDto],
  })
  history: BalanceHistoryEntryDto[];

  @FieldDefine({
    description: 'yearly income/expense breakdown ordered from oldest to newest',
    type: [YearlyBreakdownDto],
  })
  breakdown: YearlyBreakdownDto[];
}
