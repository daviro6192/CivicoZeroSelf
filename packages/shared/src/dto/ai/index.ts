import { FieldDefine } from '../../decorators';
import {
  AI_OPERATION_TYPES,
  AiOperationType,
  ENTITY_EXTRACTION_TYPES,
  EntityExtractionType,
  BALANCE_SHEET_TYPES,
  BalanceSheetType,
  ASSEMBLY_TYPES,
  AssemblyType,
  CONVOCATION_TYPES,
  ConvocationType,
} from '../../types/enums';

// --- AI Analyze Document Request ---

export class AiAnalyzeDocumentRequestDto {
  @FieldDefine({
    description: 'document content to analyze (plain text)',
    example: 'Verbale assemblea condominio del 12 marzo 2026...',
  })
  content: string;
}

// --- AI Summarize Balance Sheet Request ---

export class AiSummarizeBalanceRequestDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'balance sheet id (consuntivo or preventivo)', format: 'uuid' })
  balanceSheetId: string;

  @FieldDefine({ description: 'force regeneration ignoring cache', type: 'boolean', required: false })
  force?: boolean;
}

// --- AI Job Response ---

export class AiJobResponseDto {
  @FieldDefine({ description: 'job id', format: 'uuid' })
  jobId: string;

  @FieldDefine({ description: 'job status', example: 'processing' })
  status: string;

  @FieldDefine({ description: 'progress percentage 0-100', type: 'number', example: 45 })
  progress: number;

  @FieldDefine({
    description: 'current processing step description',
    required: false,
    example: 'Analisi pagina 3 di 8',
  })
  step?: string;

  @FieldDefine({ description: 'operation type', values: AI_OPERATION_TYPES })
  operationType: AiOperationType;

  @FieldDefine({ description: 'result payload (when completed)', required: false })
  result?: Record<string, unknown>;

  @FieldDefine({ description: 'error message (when failed)', required: false })
  error?: string;

  @FieldDefine({ description: 'job creation date', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'job completion date', type: 'date', required: false })
  completedAt?: string;
}

// --- AI Usage Entry (defined before AiUsageResponseDto) ---

export class AiUsageEntryDto {
  @FieldDefine({ description: 'operation type', values: AI_OPERATION_TYPES })
  operationType: AiOperationType;

  @FieldDefine({ description: 'operations used this month', type: 'number', example: 8 })
  used: number;

  @FieldDefine({ description: 'monthly limit', type: 'number', example: 100 })
  limit: number;

  @FieldDefine({ description: 'tokens consumed', type: 'number', example: 4200 })
  tokensUsed: number;

  @FieldDefine({ description: 'operations remaining this month (limit - used)', type: 'number', example: 92 })
  remaining: number;
}

// --- AI Entity Extraction ---

export class ExtractEntityRequestDto {
  @FieldDefine({ description: 'entity type to extract', values: ENTITY_EXTRACTION_TYPES, example: 'invoice' })
  entityType: EntityExtractionType;
}

export class ExtractedInvoiceDto {
  @FieldDefine({ description: 'invoice number' })
  number: string;

  @FieldDefine({ description: 'issue date YYYY-MM-DD' })
  issueDate: string;

  @FieldDefine({ description: 'due date YYYY-MM-DD', required: false })
  dueDate: string | null;

  @FieldDefine({ description: 'amount', type: 'float' })
  amount: number;

  @FieldDefine({ description: 'description', required: false })
  description: string | null;

  @FieldDefine({ description: 'supplier name extracted' })
  supplierName: string;

  @FieldDefine({ description: 'supplier vat', required: false })
  supplierVat: string | null;

  @FieldDefine({ description: 'supplier tax id', required: false })
  supplierTaxId: string | null;

  @FieldDefine({ description: 'payment method', required: false })
  paymentMethod: string | null;

  @FieldDefine({ description: 'extraction confidence 0..1', type: 'float' })
  confidence: number;
}

export class ExtractedBalanceSheetLineDto {
  @FieldDefine({ description: 'category snake_case' })
  category: string;

  @FieldDefine({ description: 'amount', type: 'float' })
  amount: number;

  @FieldDefine({ description: 'notes', required: false })
  notes?: string;
}

export class ExtractedBalanceSheetDto {
  @FieldDefine({ description: 'year', type: 'number' })
  year: number;

  @FieldDefine({ description: 'type', values: BALANCE_SHEET_TYPES })
  type: BalanceSheetType;

  @FieldDefine({ description: 'total amount', type: 'float' })
  total: number;

  @FieldDefine({ description: 'lines', type: [ExtractedBalanceSheetLineDto] })
  lines: ExtractedBalanceSheetLineDto[];

  @FieldDefine({ description: 'extraction confidence 0..1', type: 'float' })
  confidence: number;
}

export class ExtractedAssemblyAgendaItemDto {
  @FieldDefine({ description: 'agenda item title' })
  title: string;

  @FieldDefine({ description: 'description', required: false })
  description?: string;
}

export class ExtractedAssemblyDto {
  @FieldDefine({ description: 'assembly title' })
  title: string;

  @FieldDefine({ description: 'type', values: ASSEMBLY_TYPES })
  type: AssemblyType;

  @FieldDefine({ description: 'date YYYY-MM-DD' })
  date: string;

  @FieldDefine({ description: 'time HH:MM' })
  time: string;

  @FieldDefine({ description: 'location' })
  location: string;

  @FieldDefine({ description: 'convocation', values: CONVOCATION_TYPES, required: false })
  convocation: ConvocationType | null;

  @FieldDefine({ description: 'agenda items', type: [ExtractedAssemblyAgendaItemDto] })
  agendaItems: ExtractedAssemblyAgendaItemDto[];

  @FieldDefine({ description: 'extraction confidence 0..1', type: 'float' })
  confidence: number;
}

// --- From-document creation DTOs ---

export class SupplierCreateInlineDto {
  @FieldDefine({ description: 'supplier company name', minLength: 2, maxLength: 200 })
  company: string;

  @FieldDefine({ description: 'vat number', required: false, maxLength: 30 })
  vat?: string;

  @FieldDefine({ description: 'tax id', required: false, maxLength: 30 })
  taxId?: string;
}

export class CreateInvoiceFromDocumentDto {
  @FieldDefine({ description: 'source document id', format: 'uuid' })
  documentId: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'invoice number', minLength: 1, maxLength: 50 })
  number: string;

  @FieldDefine({ description: 'issue date YYYY-MM-DD', type: 'date' })
  issueDate: string;

  @FieldDefine({ description: 'due date YYYY-MM-DD', type: 'date', required: false })
  dueDate?: string;

  @FieldDefine({ description: 'amount', type: 'float', min: 0.01, max: 1000000 })
  amount: number;

  @FieldDefine({ description: 'description', maxLength: 500, required: false })
  description?: string;

  @FieldDefine({
    description: 'existing supplier id (or supplierCreate to create new)',
    format: 'uuid',
    required: false,
  })
  supplierId?: string;

  @FieldDefine({ description: 'create new supplier inline', type: SupplierCreateInlineDto, required: false })
  supplierCreate?: SupplierCreateInlineDto;
}

export class CreateBalanceSheetFromDocumentLineDto {
  @FieldDefine({ description: 'category snake_case', maxLength: 80 })
  category: string;

  @FieldDefine({ description: 'amount', type: 'float', min: 0 })
  amount: number;

  @FieldDefine({ description: 'notes', maxLength: 200, required: false })
  notes?: string;
}

export class CreateBalanceSheetFromDocumentDto {
  @FieldDefine({ description: 'source document id', format: 'uuid' })
  documentId: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'year', type: 'number', min: 1900, max: 2100 })
  year: number;

  @FieldDefine({ description: 'type', values: BALANCE_SHEET_TYPES })
  type: BalanceSheetType;

  @FieldDefine({ description: 'lines', type: [CreateBalanceSheetFromDocumentLineDto] })
  lines: CreateBalanceSheetFromDocumentLineDto[];
}

export class CreateAssemblyFromDocumentAgendaItemDto {
  @FieldDefine({ description: 'agenda item title', maxLength: 200 })
  title: string;

  @FieldDefine({ description: 'description', maxLength: 1000, required: false })
  description?: string;
}

export class CreateAssemblyFromDocumentDto {
  @FieldDefine({ description: 'source document id', format: 'uuid' })
  documentId: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'title', maxLength: 200 })
  title: string;

  @FieldDefine({ description: 'type', values: ASSEMBLY_TYPES })
  type: AssemblyType;

  @FieldDefine({ description: 'date YYYY-MM-DD', type: 'date' })
  date: string;

  @FieldDefine({ description: 'time HH:MM', maxLength: 5 })
  time: string;

  @FieldDefine({ description: 'location', maxLength: 200 })
  location: string;

  @FieldDefine({ description: 'convocation', values: CONVOCATION_TYPES, required: false })
  convocation?: ConvocationType;

  @FieldDefine({ description: 'agenda items', type: [CreateAssemblyFromDocumentAgendaItemDto] })
  agendaItems: CreateAssemblyFromDocumentAgendaItemDto[];
}

// --- AI Usage Response ---

export class AiUsageResponseDto {
  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'billing month', example: '2026-03' })
  month: string;

  @FieldDefine({ description: 'usage breakdown by operation type', type: [AiUsageEntryDto] })
  operations: AiUsageEntryDto[];

  @FieldDefine({ description: 'total tokens consumed this month', type: 'number', example: 15200 })
  totalTokens: number;

  @FieldDefine({ description: 'estimated cost in euros', type: 'float', example: 1.52 })
  estimatedCost: number;
}
