import { FieldDefine } from '../../decorators';
import { BankMovementResponseDto } from './bank-movements';

export const MATCH_SEVERITIES = ['green', 'yellow', 'red'] as const;
export type MatchSeverityDto = (typeof MATCH_SEVERITIES)[number];

export class ReconciliationTargetDto {
  @FieldDefine({ description: 'matched invoice id', format: 'uuid', required: false })
  invoiceId?: string;

  @FieldDefine({ description: 'matched rate id', format: 'uuid', required: false })
  rateId?: string;

  @FieldDefine({ description: 'allocated amount', type: 'float', example: 1220.0 })
  amount: number;

  @FieldDefine({ description: 'human readable target label' })
  label: string;
}

export class ReconciliationProposalDto {
  @FieldDefine({ description: 'proposed targets with allocations', type: [ReconciliationTargetDto] })
  targets: ReconciliationTargetDto[];

  @FieldDefine({ description: 'match score 0-1', type: 'float', example: 0.85 })
  score: number;

  @FieldDefine({ description: 'why this match was proposed' })
  reason: string;

  @FieldDefine({ description: 'whether the allocation settles targets and movement in full' })
  exact: boolean;
}

export class ReconciliationMovementDto {
  @FieldDefine({ description: 'bank movement', type: BankMovementResponseDto })
  movement: BankMovementResponseDto;

  @FieldDefine({ description: 'match severity', values: MATCH_SEVERITIES })
  severity: MatchSeverityDto;

  @FieldDefine({ description: 'ranked match proposals', type: [ReconciliationProposalDto] })
  proposals: ReconciliationProposalDto[];
}

export class UnmatchedInvoiceDto {
  @FieldDefine({ description: 'invoice id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'invoice number' })
  number: string;

  @FieldDefine({ description: 'supplier name' })
  supplierName: string;

  @FieldDefine({ description: 'issue date', type: 'date' })
  issueDate: string;

  @FieldDefine({ description: 'invoice total', type: 'float' })
  amount: number;

  @FieldDefine({ description: 'residual amount still to be matched', type: 'float' })
  residual: number;
}

export class OpenRateDto {
  @FieldDefine({ description: 'rate id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'human readable rate label' })
  label: string;

  @FieldDefine({ description: 'residual amount still due', type: 'float' })
  residual: number;
}

export class ReconciliationDashboardDto {
  @FieldDefine({ description: 'movements to reconcile with proposals', type: [ReconciliationMovementDto] })
  movements: ReconciliationMovementDto[];

  @FieldDefine({ description: 'unmatched open invoices (persistent queue)', type: [UnmatchedInvoiceDto] })
  unmatchedInvoices: UnmatchedInvoiceDto[];

  @FieldDefine({ description: 'open rates', type: [OpenRateDto] })
  openRates: OpenRateDto[];
}

export class ReconciliationQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;
}

export class ConfirmMatchLineDto {
  @FieldDefine({ description: 'invoice id target', format: 'uuid', required: false })
  invoiceId?: string;

  @FieldDefine({ description: 'rate id target', format: 'uuid', required: false })
  rateId?: string;

  @FieldDefine({ description: 'expense/income account code for quick entry (rosso)', maxLength: 20, required: false })
  accountCode?: string;

  @FieldDefine({ description: 'allocated amount', type: 'float', min: 0.01 })
  amount: number;
}

export class ConfirmReconciliationDto {
  @FieldDefine({ description: 'bank movement id', format: 'uuid' })
  movementId: string;

  @FieldDefine({ description: 'confirmed allocations, must sum to the movement amount', type: [ConfirmMatchLineDto] })
  matches: ConfirmMatchLineDto[];
}
