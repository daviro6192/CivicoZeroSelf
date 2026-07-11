import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';

export const F24_STATES = ['to_download', 'downloaded', 'paid'] as const;
export type F24StateDto = (typeof F24_STATES)[number];

export class F24PendingItemDto {
  @FieldDefine({ description: 'withholding debt id', format: 'uuid' })
  debtId: string;

  @FieldDefine({ description: 'source invoice number', example: 'RIT-2026-01' })
  invoiceNumber: string;

  @FieldDefine({ description: 'supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'supplier name' })
  supplierName: string;

  @FieldDefine({ description: 'withheld amount', type: 'float', example: 200.0 })
  amount: number;

  @FieldDefine({ description: 'withholding rate (4 or 20)', type: 'number', example: 20 })
  ritenutaType: number;

  @FieldDefine({ description: 'codice tributo (1019, 1020, 1040)', example: '1040' })
  codiceTributo: string;

  @FieldDefine({ description: 'invoice payment date', type: 'date' })
  paymentDate: string;
}

export class F24PendingMonthDto {
  @FieldDefine({ description: 'payment month (1-12)', type: 'number', example: 6 })
  month: number;

  @FieldDefine({ description: 'payment year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'total withheld in the month', type: 'float', example: 200.0 })
  total: number;

  @FieldDefine({ description: 'pending withholding debts of the month', type: [F24PendingItemDto] })
  items: F24PendingItemDto[];
}

export class F24PendingResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'configured threshold (sbarramento) in euro', type: 'float', example: 250.0 })
  threshold: number;

  @FieldDefine({ description: 'total pending withholdings', type: 'float', example: 200.0 })
  totalPending: number;

  @FieldDefine({ description: 'whether the pending total reaches the threshold' })
  thresholdReached: boolean;

  @FieldDefine({ description: 'expected due date for the next payment', type: 'date', required: false })
  nextDueDate?: string;

  @FieldDefine({ description: 'pending debts grouped by payment month', type: [F24PendingMonthDto] })
  months: F24PendingMonthDto[];
}

export class GetF24PendingQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;
}

export class GenerateF24Dto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'supplier ids to exclude from this F24', type: ['string'], required: false })
  excludeSupplierIds?: string[];
}

export class F24LineResponseDto {
  @FieldDefine({ description: 'codice tributo', example: '1040' })
  codiceTributo: string;

  @FieldDefine({ description: 'reference month (1-12)', type: 'number', example: 6 })
  referenceMonth: number;

  @FieldDefine({ description: 'reference year', type: 'number', example: 2026 })
  referenceYear: number;

  @FieldDefine({ description: 'amount due', type: 'float', example: 200.0 })
  amount: number;
}

export class F24ResponseDto {
  @FieldDefine({ description: 'f24 id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', required: false })
  buildingName?: string;

  @FieldDefine({ description: 'payment due date', type: 'date' })
  dueDate: string;

  @FieldDefine({ description: 'f24 state', values: F24_STATES })
  state: F24StateDto;

  @FieldDefine({ description: 'total amount due', type: 'float', example: 200.0 })
  totalAmount: number;

  @FieldDefine({ description: 'manual payment date', type: 'date', required: false })
  paidAt?: string;

  @FieldDefine({ description: 'generated pdf document id', format: 'uuid', required: false })
  pdfDocumentId?: string;

  @FieldDefine({ description: 'whether the telematic tracciato is available' })
  hasTracciato: boolean;

  @FieldDefine({ description: 'number of withholding debts included', type: 'number', example: 3 })
  debtsCount: number;

  @FieldDefine({ description: 'aggregated lines by codice tributo and reference period', type: [F24LineResponseDto] })
  lines: F24LineResponseDto[];

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

export class ListF24QueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by state', values: F24_STATES, required: false })
  state?: F24StateDto;
}

export class MarkF24PaidDto {
  @FieldDefine({ description: 'manual payment date (defaults to today)', type: 'date', required: false })
  paidDate?: string;
}

export class F24AlertsResponseDto {
  @FieldDefine({ description: 'unpaid f24 already due (blocking alert)', type: [F24ResponseDto] })
  overdue: F24ResponseDto[];

  @FieldDefine({ description: 'unpaid f24 due within the next 7 days', type: [F24ResponseDto] })
  dueSoon: F24ResponseDto[];
}
