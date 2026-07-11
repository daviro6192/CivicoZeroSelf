import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { TRANSACTION_TYPES, TransactionType } from '../../types/enums';

// --- Bank movement (reconciliation queue) ---

export class BankMovementResponseDto {
  @FieldDefine({ description: 'movement id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'value date', type: 'date' })
  date: string;

  @FieldDefine({ description: 'amount (always positive)', type: 'float', example: 525.0 })
  amount: number;

  @FieldDefine({ description: 'movement sign', values: TRANSACTION_TYPES })
  sign: TransactionType;

  @FieldDefine({ description: 'description / causale' })
  description: string;

  @FieldDefine({ description: 'counterpart when available', required: false })
  counterpart?: string;

  @FieldDefine({ description: 'account iban extracted from the statement', required: false })
  iban?: string;

  @FieldDefine({ description: 'routed building id, null when unassigned', format: 'uuid', required: false })
  buildingId?: string | null;

  @FieldDefine({ description: 'routed building name', required: false })
  buildingName?: string;

  @FieldDefine({ description: 'whether the movement has been reconciled' })
  reconciled: boolean;

  @FieldDefine({ description: 'import batch id', format: 'uuid' })
  importBatch: string;

  @FieldDefine({ description: 'source file name', required: false })
  fileName?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

export class ListBankMovementsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'only unassigned movements (no building)', type: 'boolean', required: false })
  unassigned?: boolean;

  @FieldDefine({ description: 'filter by reconciled flag', type: 'boolean', required: false })
  reconciled?: boolean;

  @FieldDefine({ description: 'filter by sign', values: TRANSACTION_TYPES, required: false })
  sign?: TransactionType;
}

export class AssignBankMovementDto {
  @FieldDefine({ description: 'building id to route the movement to', format: 'uuid' })
  buildingId: string;
}

export class UpdateBankMovementDto {
  @FieldDefine({ description: 'movement value date', type: 'date', required: false, example: '2026-06-15' })
  date?: string;

  @FieldDefine({ description: 'description / causale', minLength: 1, maxLength: 500, required: false })
  description?: string;

  @FieldDefine({ description: 'amount (always positive)', type: 'float', min: 0.01, required: false, example: 525.0 })
  amount?: number;
}

// --- Import ---

export class ImportBankStatementFileResultDto {
  @FieldDefine({ description: 'uploaded file name' })
  fileName: string;

  @FieldDefine({ description: 'iban extracted from the file', required: false })
  iban?: string;

  @FieldDefine({ description: 'building routed via iban lookup', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'routed building name', required: false })
  buildingName?: string;

  @FieldDefine({ description: 'movements imported from this file', type: 'number' })
  rows: number;

  @FieldDefine({ description: 'incoming movements', type: 'number' })
  entrate: number;

  @FieldDefine({ description: 'outgoing movements', type: 'number' })
  uscite: number;

  @FieldDefine({ description: 'movements skipped as already imported', type: 'number' })
  duplicates: number;

  @FieldDefine({ description: 'parser warnings', type: ['string'], required: false })
  warnings?: string[];

  @FieldDefine({ description: 'error code when the file failed', required: false })
  error?: string;
}

export class ImportBankStatementsPerBuildingDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name' })
  buildingName: string;

  @FieldDefine({ description: 'movements routed to the building', type: 'number' })
  rows: number;
}

export class ImportBankStatementsSummaryDto {
  @FieldDefine({ description: 'files processed', type: 'number' })
  files: number;

  @FieldDefine({ description: 'movements imported', type: 'number' })
  rows: number;

  @FieldDefine({ description: 'incoming movements', type: 'number' })
  entrate: number;

  @FieldDefine({ description: 'outgoing movements', type: 'number' })
  uscite: number;

  @FieldDefine({ description: 'movements skipped as duplicates', type: 'number' })
  duplicates: number;

  @FieldDefine({ description: 'movements without a routed building', type: 'number' })
  unassigned: number;

  @FieldDefine({ description: 'movements per building', type: [ImportBankStatementsPerBuildingDto] })
  perBuilding: ImportBankStatementsPerBuildingDto[];
}

export class ImportBankStatementsResponseDto {
  @FieldDefine({ description: 'per-file results', type: [ImportBankStatementFileResultDto] })
  results: ImportBankStatementFileResultDto[];

  @FieldDefine({ description: 'aggregate summary', type: ImportBankStatementsSummaryDto })
  summary: ImportBankStatementsSummaryDto;
}
