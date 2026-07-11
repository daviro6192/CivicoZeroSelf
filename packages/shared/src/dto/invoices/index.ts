import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { SUPPLIER_CATEGORIES, SupplierCategory } from '../../types/enums';

export const INVOICE_STATUSES = ['unpaid', 'paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const INVOICE_STATES = ['suspended', 'duplicate', 'acquired'] as const;
export type InvoiceState = (typeof INVOICE_STATES)[number];

export const INVOICE_STATE_LABELS: Record<InvoiceState, string> = {
  suspended: 'Sospesa',
  duplicate: 'Duplicato potenziale',
  acquired: 'Acquisita',
};

export class CreateInvoiceDto {
  @FieldDefine({ description: 'invoice number', minLength: 1, maxLength: 50, example: 'INV-2026-001' })
  number: string;

  @FieldDefine({ description: 'issue date (iso yyyy-mm-dd)', type: 'date', example: '2026-03-15' })
  issueDate: string;

  @FieldDefine({ description: 'due date (iso yyyy-mm-dd)', type: 'date', required: false, example: '2026-04-15' })
  dueDate?: string;

  @FieldDefine({ description: 'amount', type: 'float', min: 0.01, max: 1000000, example: 1250.5 })
  amount: number;

  @FieldDefine({ description: 'description / notes', maxLength: 500, required: false })
  description?: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'supplier id', format: 'uuid' })
  supplierId: string;

  @FieldDefine({ description: 'optional maintenance id linked', format: 'uuid', required: false })
  maintenanceId?: string;
}

export class UpdateInvoiceDto {
  @FieldDefine({ description: 'invoice number', minLength: 1, maxLength: 50, required: false })
  number?: string;

  @FieldDefine({ description: 'issue date', type: 'date', required: false })
  issueDate?: string;

  @FieldDefine({ description: 'due date', type: 'date', required: false })
  dueDate?: string;

  @FieldDefine({ description: 'amount', type: 'float', min: 0.01, max: 1000000, required: false })
  amount?: number;

  @FieldDefine({ description: 'description', maxLength: 500, required: false })
  description?: string;

  @FieldDefine({ description: 'supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'maintenance id', format: 'uuid', required: false })
  maintenanceId?: string;
}

export class MarkInvoicePaidDto {
  @FieldDefine({ description: 'payment date', type: 'date', example: '2026-04-10' })
  paidAt: string;

  @FieldDefine({ description: 'payment method (bonifico, contanti, assegno, etc)', maxLength: 50, required: false })
  paymentMethod?: string;

  @FieldDefine({ description: 'payment note', maxLength: 500, required: false })
  paymentNote?: string;
}

export class InvoiceResponseDto {
  @FieldDefine({ description: 'invoice id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'invoice number' })
  number: string;

  @FieldDefine({ description: 'issue date', type: 'date' })
  issueDate: string;

  @FieldDefine({ description: 'due date', type: 'date', required: false })
  dueDate?: string | null;

  @FieldDefine({ description: 'amount', type: 'float' })
  amount: number;

  @FieldDefine({ description: 'description', required: false })
  description?: string | null;

  @FieldDefine({ description: 'status', values: INVOICE_STATUSES })
  status: InvoiceStatus;

  @FieldDefine({ description: 'payment method', required: false })
  paymentMethod?: string | null;

  @FieldDefine({ description: 'payment note', required: false })
  paymentNote?: string | null;

  @FieldDefine({ description: 'paid at', type: 'date', required: false })
  paidAt?: string | null;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name' })
  buildingName: string;

  @FieldDefine({ description: 'supplier id, null for suspended invoices', format: 'uuid', required: false })
  supplierId?: string | null;

  @FieldDefine({ description: 'supplier name (registered supplier or raw name from the xml)' })
  supplierName: string;

  @FieldDefine({ description: 'acquisition state', values: INVOICE_STATES })
  state: InvoiceState;

  @FieldDefine({ description: 'taxable amount (imponibile)', type: 'float', required: false })
  imponibile?: number | null;

  @FieldDefine({ description: 'vat amount', type: 'float', required: false })
  iva?: number | null;

  @FieldDefine({ description: 'vat rate percent', type: 'float', required: false })
  aliquotaIva?: number | null;

  @FieldDefine({ description: 'withholding amount from the invoice', type: 'float', required: false })
  ritenutaAmount?: number | null;

  @FieldDefine({ description: 'withholding rate (0, 4 or 20)', type: 'number', required: false })
  ritenutaType?: number | null;

  @FieldDefine({ description: 'fiscal year', type: 'number', required: false })
  fiscalYear?: number | null;

  @FieldDefine({ description: 'supplier vat number from the xml', required: false })
  supplierPiva?: string | null;

  @FieldDefine({ description: 'source xml document id', format: 'uuid', required: false })
  xmlDocumentId?: string | null;

  @FieldDefine({ description: 'maintenance id', format: 'uuid', required: false })
  maintenanceId?: string | null;

  @FieldDefine({ description: 'paid transaction id', format: 'uuid', required: false })
  paidTransactionId?: string | null;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

export class ListInvoicesQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'filter by status', values: INVOICE_STATUSES, required: false })
  status?: InvoiceStatus;

  @FieldDefine({ description: 'filter by acquisition state', values: INVOICE_STATES, required: false })
  state?: InvoiceState;
}

// --- FatturaPA XML import ---

export class ImportInvoicesXmlDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;
}

export class ImportInvoiceXmlResultDto {
  @FieldDefine({ description: 'uploaded file name' })
  fileName: string;

  @FieldDefine({ description: 'invoice number, when parsed', required: false })
  number?: string;

  @FieldDefine({ description: 'result for this document', values: [...INVOICE_STATES, 'error'] })
  outcome: InvoiceState | 'error';

  @FieldDefine({ description: 'created invoice id', format: 'uuid', required: false })
  invoiceId?: string;

  @FieldDefine({ description: 'error code when outcome is error', required: false })
  error?: string;
}

export class ImportInvoicesXmlSummaryDto {
  @FieldDefine({ description: 'total documents processed', type: 'number' })
  total: number;

  @FieldDefine({ description: 'acquired count', type: 'number' })
  acquired: number;

  @FieldDefine({ description: 'suspended count', type: 'number' })
  suspended: number;

  @FieldDefine({ description: 'potential duplicates count', type: 'number' })
  duplicate: number;

  @FieldDefine({ description: 'errors count', type: 'number' })
  errors: number;
}

export class ImportInvoicesXmlResponseDto {
  @FieldDefine({ description: 'per-document results', type: [ImportInvoiceXmlResultDto] })
  results: ImportInvoiceXmlResultDto[];

  @FieldDefine({ description: 'aggregate summary', type: ImportInvoicesXmlSummaryDto })
  summary: ImportInvoicesXmlSummaryDto;
}

// --- Suspended invoice supplier assignment ---

export class InvoiceSupplierCreateDto {
  @FieldDefine({ description: 'company name', minLength: 2, maxLength: 150 })
  company: string;

  @FieldDefine({ description: 'service category', values: SUPPLIER_CATEGORIES, required: false })
  category?: SupplierCategory;

  @FieldDefine({ description: 'default withholding rate (0, 4 or 20)', type: 'number', required: false })
  ritenutaType?: number;

  @FieldDefine({ description: 'default expense account code (mastro)', maxLength: 20, required: false })
  defaultExpenseAccountCode?: string;
}

export class AssignInvoiceSupplierDto {
  @FieldDefine({ description: 'existing supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'inline supplier registration', type: InvoiceSupplierCreateDto, required: false })
  supplierCreate?: InvoiceSupplierCreateDto;
}

export class ConfirmInvoiceRitenutaDto {
  @FieldDefine({ description: 'confirmed withholding rate (0, 4 or 20)', type: 'number', example: 20 })
  ritenutaType: number;
}
