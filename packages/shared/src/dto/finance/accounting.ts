import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { ACCOUNT_TYPES, AccountType, JOURNAL_SOURCE_TYPES, JournalSourceType } from '../../types/enums';

// --- Account Response ---

export class AccountResponseDto {
  @FieldDefine({ description: 'account id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'account code', example: '5.01' })
  code: string;

  @FieldDefine({ description: 'account name', example: 'Energia elettrica' })
  name: string;

  @FieldDefine({ description: 'account type', values: ACCOUNT_TYPES })
  type: AccountType;

  @FieldDefine({ description: 'parent account id', format: 'uuid', required: false })
  parentId?: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'nota integrativa text attached to the account', required: false })
  notaIntegrativa?: string;

  @FieldDefine({ description: 'whether the account is active' })
  isActive: boolean;

  @FieldDefine({ description: 'number of child accounts', type: 'number', example: 0 })
  childrenCount: number;

  @FieldDefine({ description: 'number of journal lines posted on the account', type: 'number', example: 12 })
  linesCount: number;
}

// --- Account Create / Update ---

export class CreateAccountDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'account code, unique per building', minLength: 1, maxLength: 20, example: '5.13' })
  code: string;

  @FieldDefine({ description: 'account name', minLength: 1, maxLength: 100, example: 'Disinfestazione' })
  name: string;

  @FieldDefine({ description: 'account type', values: ACCOUNT_TYPES })
  type: AccountType;

  @FieldDefine({ description: 'parent account id (must have the same type)', format: 'uuid', required: false })
  parentId?: string;
}

export class UpdateAccountDto {
  @FieldDefine({ description: 'account code, unique per building', minLength: 1, maxLength: 20, required: false })
  code?: string;

  @FieldDefine({ description: 'account name', minLength: 1, maxLength: 100, required: false })
  name?: string;
}

export class ListAccountsQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'include inactive accounts', type: 'boolean', required: false })
  includeInactive?: boolean;
}

export class SeedAccountsDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;
}

// --- Journal Lines ---

export class CreateJournalLineDto {
  @FieldDefine({ description: 'account id (leaf account of the building chart)', format: 'uuid' })
  accountId: string;

  @FieldDefine({ description: 'debit amount (dare)', type: 'float', min: 0, required: false, example: 250.0 })
  debit?: number;

  @FieldDefine({ description: 'credit amount (avere)', type: 'float', min: 0, required: false, example: 0 })
  credit?: number;
}

export class JournalLineResponseDto {
  @FieldDefine({ description: 'line id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'account id', format: 'uuid' })
  accountId: string;

  @FieldDefine({ description: 'account code', example: '5.01' })
  accountCode: string;

  @FieldDefine({ description: 'account name', example: 'Energia elettrica' })
  accountName: string;

  @FieldDefine({ description: 'debit amount (dare)', type: 'float', example: 250.0 })
  debit: number;

  @FieldDefine({ description: 'credit amount (avere)', type: 'float', example: 0 })
  credit: number;
}

// --- Journal Entry ---

export class CreateJournalEntryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'value date (data valuta)', type: 'date', example: '2026-03-15' })
  date: string;

  @FieldDefine({ description: 'entry description', minLength: 2, maxLength: 500, example: 'Fattura pulizie marzo' })
  description: string;

  @FieldDefine({
    description: 'fiscal year override (computed from date when omitted)',
    type: 'number',
    required: false,
  })
  fiscalYear?: number;

  @FieldDefine({ description: 'journal lines, debits must equal credits', type: [CreateJournalLineDto] })
  lines: CreateJournalLineDto[];
}

export class ReverseJournalEntryDto {
  @FieldDefine({ description: 'reversal value date (defaults to today)', type: 'date', required: false })
  date?: string;

  @FieldDefine({ description: 'reversal description', maxLength: 500, required: false })
  description?: string;
}

export class JournalEntryResponseDto {
  @FieldDefine({ description: 'entry id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'value date (data valuta)', type: 'date' })
  date: string;

  @FieldDefine({ description: 'entry description' })
  description: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  fiscalYear: number;

  @FieldDefine({ description: 'source type of the entry', values: JOURNAL_SOURCE_TYPES })
  sourceType: JournalSourceType;

  @FieldDefine({ description: 'source record id (rate, credit note, ...)', format: 'uuid', required: false })
  sourceId?: string;

  @FieldDefine({ description: 'lock timestamp, entry is sealed when set', type: 'date', required: false })
  lockedAt?: string;

  @FieldDefine({ description: 'id of the entry this one reverses', format: 'uuid', required: false })
  reversalOfId?: string;

  @FieldDefine({
    description: 'id of the reversal entry, when this entry has been reversed',
    format: 'uuid',
    required: false,
  })
  reversedById?: string;

  @FieldDefine({ description: 'total debit (dare)', type: 'float', example: 250.0 })
  totalDebit: number;

  @FieldDefine({ description: 'total credit (avere)', type: 'float', example: 250.0 })
  totalCredit: number;

  @FieldDefine({ description: 'journal lines', type: [JournalLineResponseDto] })
  lines: JournalLineResponseDto[];

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Nota Integrativa ---

export class UpdateNotaIntegrativaDto {
  @FieldDefine({ description: 'nota integrativa text, empty to clear', maxLength: 5000, required: false })
  text?: string;
}

// --- Multi-part Statement (rendiconto) ---

export class StatementQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  fiscalYear: number;
}

export class StatementLineDto {
  @FieldDefine({ description: 'account id', format: 'uuid' })
  accountId: string;

  @FieldDefine({ description: 'account code', example: '1.02' })
  code: string;

  @FieldDefine({ description: 'account name', example: 'Banca c/c' })
  name: string;

  @FieldDefine({ description: 'parent account id', format: 'uuid', required: false })
  parentId?: string;

  @FieldDefine({ description: 'line amount with the natural sign of its section', type: 'float', example: 1200.5 })
  amount: number;

  @FieldDefine({ description: 'nota integrativa text attached to the account', required: false })
  notaIntegrativa?: string;
}

export class StatementSectionDto {
  @FieldDefine({ description: 'section total', type: 'float', example: 15400.0 })
  total: number;

  @FieldDefine({ description: 'section lines (leaf accounts)', type: [StatementLineDto] })
  lines: StatementLineDto[];
}

export class StatoPatrimonialeDto {
  @FieldDefine({ description: 'assets section (attività)', type: StatementSectionDto })
  assets: StatementSectionDto;

  @FieldDefine({ description: 'liabilities section (passività)', type: StatementSectionDto })
  liabilities: StatementSectionDto;

  @FieldDefine({ description: 'equity section (patrimonio netto)', type: StatementSectionDto })
  equity: StatementSectionDto;

  @FieldDefine({ description: 'cumulative undistributed result up to the period end', type: 'float', example: 400.0 })
  cumulativeResult: number;

  @FieldDefine({ description: 'whether assets equal liabilities plus equity plus result' })
  balanced: boolean;
}

export class ContoEconomicoDto {
  @FieldDefine({ description: 'income section (ricavi di competenza)', type: StatementSectionDto })
  income: StatementSectionDto;

  @FieldDefine({ description: 'expenses section (costi di competenza)', type: StatementSectionDto })
  expenses: StatementSectionDto;

  @FieldDefine({ description: 'fiscal year result (income minus expenses)', type: 'float', example: 400.0 })
  result: number;
}

export class StatementResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  fiscalYear: number;

  @FieldDefine({ description: 'fiscal period start (inclusive)', type: 'date' })
  periodStart: string;

  @FieldDefine({ description: 'fiscal period end (exclusive)', type: 'date' })
  periodEnd: string;

  @FieldDefine({ description: 'stato patrimoniale as of period end', type: StatoPatrimonialeDto })
  statoPatrimoniale: StatoPatrimonialeDto;

  @FieldDefine({ description: 'conto economico of the fiscal year', type: ContoEconomicoDto })
  contoEconomico: ContoEconomicoDto;
}

// --- Consuntivo (per-mastro summary derived from the ledger) ---

export class ConsuntivoLineDto {
  @FieldDefine({ description: 'account id', format: 'uuid' })
  accountId: string;

  @FieldDefine({ description: 'account code', example: '5.10' })
  code: string;

  @FieldDefine({ description: 'account name', example: 'Pulizie' })
  name: string;

  @FieldDefine({ description: 'amount posted in the fiscal year', type: 'float', example: 1200.0 })
  amount: number;
}

export class ConsuntivoGroupDto {
  @FieldDefine({ description: 'mastro (group account) code', example: '5' })
  code: string;

  @FieldDefine({ description: 'mastro (group account) name', example: 'Costi' })
  name: string;

  @FieldDefine({ description: 'group total', type: 'float', example: 4300.0 })
  total: number;

  @FieldDefine({ description: 'leaf account lines with non-zero amounts', type: [ConsuntivoLineDto] })
  lines: ConsuntivoLineDto[];
}

export class ConsuntivoResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  fiscalYear: number;

  @FieldDefine({ description: 'fiscal period start (inclusive)', type: 'date' })
  periodStart: string;

  @FieldDefine({ description: 'fiscal period end (exclusive)', type: 'date' })
  periodEnd: string;

  @FieldDefine({ description: 'income grouped by mastro', type: [ConsuntivoGroupDto] })
  incomeGroups: ConsuntivoGroupDto[];

  @FieldDefine({ description: 'expenses grouped by mastro', type: [ConsuntivoGroupDto] })
  expenseGroups: ConsuntivoGroupDto[];

  @FieldDefine({ description: 'total income of the fiscal year', type: 'float', example: 21000.0 })
  totalIncome: number;

  @FieldDefine({ description: 'total expenses of the fiscal year', type: 'float', example: 18500.0 })
  totalExpenses: number;

  @FieldDefine({ description: 'result (income minus expenses)', type: 'float', example: 2500.0 })
  result: number;

  @FieldDefine({ description: 'withholding debts v/Erario accrued in the fiscal year', type: 'float', example: 220.0 })
  totalWithholding: number;
}

// --- Journal Query ---

export class ListJournalEntriesQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'filter by fiscal year', type: 'number', required: false, example: 2026 })
  fiscalYear?: number;

  @FieldDefine({ description: 'filter by source type', values: JOURNAL_SOURCE_TYPES, required: false })
  sourceType?: JournalSourceType;

  @FieldDefine({
    description: 'filter by account id (entries with at least one line on the account)',
    format: 'uuid',
    required: false,
  })
  accountId?: string;
}
