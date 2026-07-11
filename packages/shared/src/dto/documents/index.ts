import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { DOCUMENT_CATEGORIES, DocumentCategory } from '../../types/enums';

// --- Upload ---

export class UploadDocumentDto {
  @FieldDefine({
    description: 'document display name',
    minLength: 2,
    maxLength: 200,
    example: 'Bilancio consuntivo 2025.pdf',
  })
  name: string;

  @FieldDefine({ description: 'document category', values: DOCUMENT_CATEGORIES })
  category: DocumentCategory;

  @FieldDefine({ description: 'building id (omit for studio-wide documents)', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({
    description: 'notes or description',
    maxLength: 1000,
    required: false,
    example: 'Bilancio approvato in assemblea del 15/03/2026',
  })
  notes?: string;

  @FieldDefine({ description: 'tags for search', type: ['string'], required: false, example: ['bilancio', '2025'] })
  tags?: string[];

  @FieldDefine({
    description: 'optional condomino id: if set, the document is visible only to that condomino',
    format: 'uuid',
    required: false,
  })
  condominoId?: string;

  @FieldDefine({ description: 'expiry date for RAS security documents', type: 'date', required: false })
  expirationDate?: string;

  @FieldDefine({
    description: 'days before expiry to send the reminder',
    type: 'number',
    min: 1,
    required: false,
    example: 30,
  })
  reminderAdvanceDays?: number;

  @FieldDefine({
    description: 'reminder recurrence in months (omit for a one-off reminder)',
    type: 'number',
    min: 1,
    required: false,
    example: 12,
  })
  recurrenceMonths?: number;
}

// --- Response ---

export class DocumentResponseDto {
  @FieldDefine({ description: 'document id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'display name', example: 'Bilancio consuntivo 2025.pdf' })
  name: string;

  @FieldDefine({ description: 'category', values: DOCUMENT_CATEGORIES })
  category: DocumentCategory;

  @FieldDefine({ description: 'mime type', example: 'application/pdf' })
  type: string;

  @FieldDefine({ description: 'file size in bytes', type: 'number', example: 1048576 })
  size: number;

  @FieldDefine({ description: 'building id (null for studio-wide documents)', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({
    description: 'building name (empty for studio-wide documents)',
    example: 'Condominio Aurora',
    required: false,
  })
  buildingName?: string;

  @FieldDefine({ description: 'uploaded by user id', format: 'uuid' })
  uploadedBy: string;

  @FieldDefine({ description: 'uploader display name', example: 'Marco Rossi' })
  uploadedByName: string;

  @FieldDefine({ description: 'notes', required: false })
  notes?: string;

  @FieldDefine({ description: 'tags', type: ['string'], required: false })
  tags?: string[];

  @FieldDefine({ description: 'ai suggested category', required: false })
  aiCategory?: string;

  @FieldDefine({ description: 'ai confidence score 0-100', type: 'number', required: false, example: 92 })
  aiConfidence?: number;

  @FieldDefine({ description: 'long description (manual or ai-generated)', required: false })
  description?: string;

  @FieldDefine({ description: 'ai-generated summary of the document content', required: false })
  aiSummary?: string;

  @FieldDefine({ description: 'when the ai summary was generated', type: 'date', required: false })
  aiSummaryGeneratedAt?: string;

  @FieldDefine({ description: 'upload date', type: 'date' })
  createdAt: string;

  @FieldDefine({
    description: 'condomino id if document is restricted (null = visible to all building condomini)',
    format: 'uuid',
    required: false,
  })
  condominoId?: string;

  @FieldDefine({ description: 'condomino full name if restricted', required: false })
  condominoName?: string;

  @FieldDefine({
    description: 'id of invoice created from this document (ai entity extraction)',
    format: 'uuid',
    required: false,
  })
  invoiceSourceId?: string | null;

  @FieldDefine({ description: 'id of balance sheet created from this document', format: 'uuid', required: false })
  balanceSheetSourceId?: string | null;

  @FieldDefine({ description: 'id of assembly created from this document', format: 'uuid', required: false })
  assemblySourceId?: string | null;

  @FieldDefine({ description: 'expiry date for RAS security documents', type: 'date', required: false })
  expirationDate?: string;

  @FieldDefine({ description: 'days before expiry to send the reminder', type: 'number', required: false })
  reminderAdvanceDays?: number;

  @FieldDefine({ description: 'reminder recurrence in months', type: 'number', required: false })
  recurrenceMonths?: number;
}

// --- Query ---

export class ListDocumentsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by category', values: DOCUMENT_CATEGORIES, required: false })
  category?: DocumentCategory;

  @FieldDefine({ description: 'filter by condomino id (admin only)', format: 'uuid', required: false })
  condominoId?: string;
}

// --- Patch ---

export class UpdateDocumentDto {
  @FieldDefine({ description: 'document display name', minLength: 2, maxLength: 200, required: false })
  name?: string;

  @FieldDefine({ description: 'document category', values: DOCUMENT_CATEGORIES, required: false })
  category?: DocumentCategory;

  @FieldDefine({ description: 'notes or short remarks', maxLength: 1000, required: false })
  notes?: string;

  @FieldDefine({ description: 'long description (manual or ai-generated)', maxLength: 5000, required: false })
  description?: string;

  @FieldDefine({ description: 'tags for search', type: ['string'], required: false })
  tags?: string[];

  @FieldDefine({ description: 'expiry date for RAS security documents', type: 'date', required: false })
  expirationDate?: string;

  @FieldDefine({ description: 'days before expiry to send the reminder', type: 'number', min: 1, required: false })
  reminderAdvanceDays?: number;

  @FieldDefine({
    description: 'reminder recurrence in months (omit for a one-off reminder)',
    type: 'number',
    min: 1,
    required: false,
  })
  recurrenceMonths?: number;
}

// --- Registro art. 1130 n.7 ---

export const REGISTRO_TYPES = ['verbali', 'contabilita', 'nomine'] as const;
export type RegistroType = (typeof REGISTRO_TYPES)[number];

export class RegistroQueryDto {
  @FieldDefine({ description: 'tipo registro: verbali, contabilita o nomine', values: REGISTRO_TYPES })
  type: RegistroType;
}
