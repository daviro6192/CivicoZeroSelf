import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { TRANSACTION_TYPES, TransactionType, TRANSACTION_SOURCES, TransactionSource } from '../../types/enums';

// --- Transaction Create ---

export class CreateTransactionDto {
  @FieldDefine({ description: 'transaction date', type: 'date', example: '2026-03-15' })
  date: string;

  @FieldDefine({
    description: 'transaction description',
    minLength: 2,
    maxLength: 500,
    example: 'Pulizia scale marzo 2026',
  })
  description: string;

  @FieldDefine({ description: 'gross amount (total)', type: 'float', min: 0.01, example: 250.0 })
  amount: number;

  @FieldDefine({ description: 'transaction type', values: TRANSACTION_TYPES })
  type: TransactionType;

  @FieldDefine({ description: 'expense/income category', example: 'pulizie' })
  category: string;

  @FieldDefine({ description: 'transaction source', values: TRANSACTION_SOURCES })
  source: TransactionSource;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'linked supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'linked condomino id', format: 'uuid', required: false })
  condominoId?: string;

  @FieldDefine({ description: 'linked maintenance id', format: 'uuid', required: false })
  maintenanceId?: string;

  @FieldDefine({ description: 'linked rate id', format: 'uuid', required: false })
  rateId?: string;

  @FieldDefine({ description: 'net amount before vat', type: 'float', required: false, example: 204.92 })
  netAmount?: number;

  @FieldDefine({ description: 'vat rate percentage', type: 'float', required: false, example: 22 })
  vatRate?: number;

  @FieldDefine({ description: 'force creation even if duplicate detected', type: 'boolean', required: false })
  forceCreate?: boolean;

  @FieldDefine({
    description: 'payment due date (only for uscita / supplier invoices)',
    type: 'date',
    required: false,
    example: '2026-04-30',
  })
  paymentDueDate?: string;

  @FieldDefine({
    description:
      'fiscal year of competence (defaults to the building fiscal year derived from date; can be overridden)',
    type: 'number',
    required: false,
    example: 2026,
  })
  fiscalYear?: number;

  @FieldDefine({
    description: 'document ids to attach (pre-uploaded via POST /documents)',
    type: ['string'],
    required: false,
  })
  attachmentIds?: string[];
}

// --- Transaction Response ---

export class TransactionResponseDto {
  @FieldDefine({ description: 'transaction id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'transaction date', type: 'date', example: '2026-03-15' })
  date: string;

  @FieldDefine({ description: 'description', example: 'Pulizia scale marzo 2026' })
  description: string;

  @FieldDefine({ description: 'gross amount', type: 'float', example: 250.0 })
  amount: number;

  @FieldDefine({ description: 'transaction type', values: TRANSACTION_TYPES })
  type: TransactionType;

  @FieldDefine({ description: 'expense category', example: 'pulizie' })
  category: string;

  @FieldDefine({ description: 'source', values: TRANSACTION_SOURCES })
  source: TransactionSource;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', required: false, example: 'Condominio Aurora' })
  buildingName?: string;

  @FieldDefine({ description: 'supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'supplier name', required: false, example: 'Idraulica Rossi Srl' })
  supplierName?: string;

  @FieldDefine({ description: 'condomino id', format: 'uuid', required: false })
  condominoId?: string;

  @FieldDefine({ description: 'maintenance id', format: 'uuid', required: false })
  maintenanceId?: string;

  @FieldDefine({ description: 'rate id', format: 'uuid', required: false })
  rateId?: string;

  @FieldDefine({ description: 'net amount', type: 'float', required: false })
  netAmount?: number;

  @FieldDefine({ description: 'vat rate', type: 'float', required: false })
  vatRate?: number;

  @FieldDefine({ description: 'vat amount', type: 'float', required: false })
  vatAmount?: number;

  @FieldDefine({ description: 'payment due date (only for uscita / supplier invoices)', type: 'date', required: false })
  paymentDueDate?: string;

  @FieldDefine({ description: 'when the transaction was marked as paid', required: false })
  paidAt?: string;

  @FieldDefine({ description: 'fiscal year of competence', type: 'number', required: false, example: 2026 })
  fiscalYear?: number;

  @FieldDefine({ description: 'attached document ids', type: ['string'], required: false })
  attachmentIds?: string[];

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Transaction Query ---

export class ListTransactionsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by type', values: TRANSACTION_TYPES, required: false })
  type?: TransactionType;

  @FieldDefine({ description: 'filter by category', required: false })
  category?: string;

  @FieldDefine({ description: 'filter by source', values: TRANSACTION_SOURCES, required: false })
  source?: TransactionSource;

  @FieldDefine({ description: 'filter from date', type: 'date', required: false })
  dateFrom?: string;

  @FieldDefine({ description: 'filter to date', type: 'date', required: false })
  dateTo?: string;

  @FieldDefine({ description: 'filter by condomino id', format: 'uuid', required: false })
  condominoId?: string;

  @FieldDefine({ description: 'filter by maintenance id', format: 'uuid', required: false })
  maintenanceId?: string;

  @FieldDefine({ description: 'filter by fiscal year of competence', type: 'number', required: false, example: 2026 })
  fiscalYear?: number;

  @FieldDefine({
    description: 'only return transactions not linked to any maintenance',
    type: 'boolean',
    required: false,
  })
  unlinkedOnly?: boolean;
}

export {
  UpdateTransactionDto,
  CreateTransactionResponseDto,
  BalanceSheetLineProposalDto,
  ApplyBalanceProposalDto,
  CashBalanceResponseDto,
  ReserveFundStatusResponseDto,
  BalanceHistoryQueryDto,
  BalanceHistoryEntryDto,
  YearlyBreakdownDto,
  BalanceHistoryResponseDto,
} from './transactions';

export {
  BulkCreateTransactionItemDto,
  BulkCreateTransactionsDto,
  BulkCreateTransactionErrorDto,
  BulkCreateTransactionsResponseDto,
} from './bulk-transactions';

export {
  RateResponseDto,
  ListRatesQueryDto,
  GenerateRatesDto,
  ListBalanceSheetsQueryDto,
  PayRateDto,
  BalanceSheetLineInputDto,
  CreateBalanceSheetDto,
  UpdateBalanceSheetDto,
  LockBalanceSheetDto,
  BalanceSheetLineDto,
  BalanceSheetResponseDto,
  ExpenseCategoryBreakdownDto,
  ExpenseDistributionDto,
  GenerateAnnualReportDto,
  AnnualReportExpenseCategoryInputDto,
  UpdateAnnualReportDto,
  ApproveAnnualReportDto,
  ListAnnualReportsQueryDto,
  AnnualReportResponseDto,
  BudgetComparisonQueryDto,
  BudgetComparisonLineDto,
  BudgetComparisonSupplierRefDto,
  BudgetComparisonResponseDto,
} from './rates';

export { CreateCreditNoteDto, ListCreditNotesQueryDto, CreditNoteResponseDto } from './credit-notes';

export {
  AccountResponseDto,
  CreateAccountDto,
  UpdateAccountDto,
  ListAccountsQueryDto,
  SeedAccountsDto,
  CreateJournalLineDto,
  JournalLineResponseDto,
  CreateJournalEntryDto,
  ReverseJournalEntryDto,
  JournalEntryResponseDto,
  ListJournalEntriesQueryDto,
  UpdateNotaIntegrativaDto,
  StatementQueryDto,
  StatementLineDto,
  StatementSectionDto,
  StatoPatrimonialeDto,
  ContoEconomicoDto,
  StatementResponseDto,
  ConsuntivoLineDto,
  ConsuntivoGroupDto,
  ConsuntivoResponseDto,
} from './accounting';

export {
  GetBudgetQueryDto,
  CreateBudgetFromConsuntivoDto,
  BudgetLineInputDto,
  UpdateBudgetDto,
  BudgetLineResponseDto,
  BudgetResponseDto,
} from './budgets';

export {
  BankMovementResponseDto,
  ListBankMovementsQueryDto,
  AssignBankMovementDto,
  UpdateBankMovementDto,
  ImportBankStatementFileResultDto,
  ImportBankStatementsPerBuildingDto,
  ImportBankStatementsSummaryDto,
  ImportBankStatementsResponseDto,
} from './bank-movements';

export {
  GenerateCuDto,
  CuQueryDto,
  CuCertificationDto,
  SendCuDto,
  SendCuResponseDto,
  Modello770QueryDto,
  Modello770RigaStDto,
  Modello770ResponseDto,
  QuadroAcQueryDto,
  QuadroAcRowDto,
  QuadroAcBuildingDto,
  QuadroAcResponseDto,
} from './fiscal-reports';

export {
  CreateBuildingWorkDto,
  UpdateBuildingWorkDto,
  ListBuildingWorksQueryDto,
  BuildingWorkResponseDto,
  AddWorkPaymentDto,
  WorkDeductionRowDto,
  WorkDeductionsResponseDto,
} from './building-works';

export {
  CondominialIncomeQueryDto,
  IncomeLetterQueryDto,
  CondominialIncomeShareDto,
  CondominialIncomeResponseDto,
  SendIncomeLettersDto,
  SendIncomeLettersResponseDto,
} from './condominial-income';

export {
  IMU_RATE,
  CreateCommonPropertyDto,
  UpdateCommonPropertyDto,
  ListCommonPropertiesQueryDto,
  CommonPropertyResponseDto,
  ImuSummaryQueryDto,
  ImuUnitShareDto,
  ImuSummaryResponseDto,
  GenerateImuF24Dto,
} from './imu';
export type { ImuRataDto } from './imu';

export {
  F24_STATES,
  F24PendingItemDto,
  F24PendingMonthDto,
  F24PendingResponseDto,
  GetF24PendingQueryDto,
  GenerateF24Dto,
  F24LineResponseDto,
  F24ResponseDto,
  ListF24QueryDto,
  MarkF24PaidDto,
  F24AlertsResponseDto,
} from './f24';
export type { F24StateDto } from './f24';

export {
  MATCH_SEVERITIES,
  ReconciliationTargetDto,
  ReconciliationProposalDto,
  ReconciliationMovementDto,
  UnmatchedInvoiceDto,
  OpenRateDto,
  ReconciliationDashboardDto,
  ReconciliationQueryDto,
  ConfirmMatchLineDto,
  ConfirmReconciliationDto,
} from './reconciliation';
export type { MatchSeverityDto } from './reconciliation';
