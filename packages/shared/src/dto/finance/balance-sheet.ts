import { FieldDefine } from '../../decorators';
import { BALANCE_SHEET_TYPES, BalanceSheetType } from '../../types/enums';

// --- Balance Sheet Line ---

export class BalanceSheetLineDto {
  @FieldDefine({ description: 'line id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'expense category', example: 'pulizie' })
  category: string;

  @FieldDefine({ description: 'amount', type: 'float', example: 3200.0 })
  amount: number;

  @FieldDefine({ description: 'notes', required: false })
  notes?: string;

  @FieldDefine({ description: 'optional supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'supplier company name (denormalized)', required: false })
  supplierName?: string;
}

// --- Balance Sheet Response ---

export class BalanceSheetResponseDto {
  @FieldDefine({ description: 'balance sheet id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'type', values: BALANCE_SHEET_TYPES })
  type: BalanceSheetType;

  @FieldDefine({ description: 'total amount', type: 'float', example: 48000.0 })
  total: number;

  @FieldDefine({ description: 'uploaded by user id', format: 'uuid' })
  uploadedBy: string;

  @FieldDefine({ description: 'ai summary text', required: false })
  aiSummary?: string;

  @FieldDefine({ description: 'ai summary generation date', type: 'date', required: false })
  aiSummaryGeneratedAt?: string;

  @FieldDefine({ description: 'lock timestamp (null if editable)', type: 'date', required: false })
  lockedAt?: string;

  @FieldDefine({ description: 'user who locked the balance sheet', format: 'uuid', required: false })
  lockedById?: string;

  @FieldDefine({ description: 'lock reason (e.g. assembly approval)', required: false })
  lockedReason?: string;

  @FieldDefine({ description: 'line items', type: [BalanceSheetLineDto], required: false })
  lines?: BalanceSheetLineDto[];

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}
