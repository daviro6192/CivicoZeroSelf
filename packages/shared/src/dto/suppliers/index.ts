import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import {
  SUPPLIER_CATEGORIES,
  SupplierCategory,
  SUPPLIER_LINK_STATUSES,
  SupplierLinkStatus,
  REGIMI_FISCALI,
  RegimeFiscale,
} from '../../types/enums';

// CF of a business (11 digits, same as p.iva) or of a natural person (16 chars).
const CODICE_FISCALE_PATTERN = /^(\d{11}|[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z])$/i;
const CODICE_DESTINATARIO_PATTERN = /^[A-Z0-9]{6,7}$/i;

// --- Create ---

export class CreateSupplierDto {
  @FieldDefine({ description: 'company name', minLength: 2, maxLength: 150, example: 'Idraulica Rossi Srl' })
  company: string;

  @FieldDefine({ description: 'contact person name', minLength: 2, maxLength: 100, example: 'Giuseppe Rossi' })
  contact: string;

  @FieldDefine({ description: 'email address', format: 'email', example: 'info@idraulicarossi.it' })
  email: string;

  @FieldDefine({ description: 'phone number', format: 'phone', example: '+39 02 9876543' })
  phone: string;

  @FieldDefine({ description: 'partita iva', format: 'piva', example: '12345678901' })
  piva: string;

  @FieldDefine({ description: 'iban', format: 'iban', required: false, example: 'IT60X0542811101000000654321' })
  iban?: string;

  @FieldDefine({ description: 'full address', required: false, example: 'Via Verdi 8, 20100 Milano' })
  address?: string;

  @FieldDefine({ description: 'service category', values: SUPPLIER_CATEGORIES })
  category: SupplierCategory;

  @FieldDefine({ description: 'codice fiscale (11 or 16 chars)', pattern: CODICE_FISCALE_PATTERN, required: false })
  codiceFiscale?: string;

  @FieldDefine({ description: 'FatturaPA fiscal regime code', values: REGIMI_FISCALI, required: false })
  regimeFiscale?: RegimeFiscale;

  @FieldDefine({ description: 'default withholding rate (0, 4 or 20)', type: 'number', required: false, example: 4 })
  ritenutaType?: number;

  @FieldDefine({ description: 'SDI recipient code', pattern: CODICE_DESTINATARIO_PATTERN, required: false })
  codiceDestinatario?: string;

  @FieldDefine({ description: 'PEC address', format: 'email', required: false })
  pec?: string;

  @FieldDefine({
    description: 'default expense account code (mastro)',
    maxLength: 20,
    required: false,
    example: '5.20',
  })
  defaultExpenseAccountCode?: string;

  @FieldDefine({ description: 'linked building ids', type: ['string'], required: false })
  buildingIds?: string[];
}

// --- Update ---

export class UpdateSupplierDto {
  @FieldDefine({ description: 'company name', minLength: 2, maxLength: 150, required: false })
  company?: string;

  @FieldDefine({ description: 'contact person name', required: false })
  contact?: string;

  @FieldDefine({ description: 'email address', format: 'email', required: false })
  email?: string;

  @FieldDefine({ description: 'phone number', format: 'phone', required: false })
  phone?: string;

  @FieldDefine({ description: 'partita iva', format: 'piva', required: false })
  piva?: string;

  @FieldDefine({ description: 'iban', format: 'iban', required: false })
  iban?: string;

  @FieldDefine({ description: 'address', required: false })
  address?: string;

  @FieldDefine({ description: 'service category', values: SUPPLIER_CATEGORIES, required: false })
  category?: SupplierCategory;

  @FieldDefine({ description: 'average rating 1-5', type: 'float', min: 1, max: 5, required: false, example: 4.5 })
  rating?: number;

  @FieldDefine({ description: 'total jobs completed', type: 'number', min: 0, required: false, example: 12 })
  jobsCompleted?: number;

  @FieldDefine({ description: 'codice fiscale (11 or 16 chars)', pattern: CODICE_FISCALE_PATTERN, required: false })
  codiceFiscale?: string;

  @FieldDefine({ description: 'FatturaPA fiscal regime code', values: REGIMI_FISCALI, required: false })
  regimeFiscale?: RegimeFiscale;

  @FieldDefine({ description: 'default withholding rate (0, 4 or 20)', type: 'number', required: false, example: 4 })
  ritenutaType?: number;

  @FieldDefine({ description: 'SDI recipient code', pattern: CODICE_DESTINATARIO_PATTERN, required: false })
  codiceDestinatario?: string;

  @FieldDefine({ description: 'PEC address', format: 'email', required: false })
  pec?: string;

  @FieldDefine({
    description: 'default expense account code (mastro)',
    maxLength: 20,
    required: false,
    example: '5.20',
  })
  defaultExpenseAccountCode?: string;

  @FieldDefine({ description: 'linked building ids', type: ['string'], required: false })
  buildingIds?: string[];
}

// --- Response (full) ---

export class SupplierResponseDto {
  @FieldDefine({ description: 'supplier id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'company name', example: 'Idraulica Rossi Srl' })
  company: string;

  @FieldDefine({ description: 'contact person', example: 'Giuseppe Rossi' })
  contact: string;

  @FieldDefine({ description: 'email', format: 'email', example: 'info@idraulicarossi.it' })
  email: string;

  @FieldDefine({ description: 'phone', example: '+39 02 9876543' })
  phone: string;

  @FieldDefine({ description: 'partita iva', example: '12345678901' })
  piva: string;

  @FieldDefine({ description: 'iban', required: false })
  iban?: string;

  @FieldDefine({ description: 'address', required: false })
  address?: string;

  @FieldDefine({ description: 'service category', values: SUPPLIER_CATEGORIES })
  category: SupplierCategory;

  @FieldDefine({
    description: 'average rating 1-5 (computed from supplier_ratings)',
    type: 'float',
    required: false,
    example: 4.5,
  })
  rating?: number;

  @FieldDefine({ description: 'number of ratings received', type: 'number', example: 12 })
  ratingsCount: number;

  @FieldDefine({ description: 'total jobs completed', type: 'number', example: 12 })
  jobsCompleted: number;

  @FieldDefine({ description: 'codice fiscale', required: false })
  codiceFiscale?: string;

  @FieldDefine({ description: 'FatturaPA fiscal regime code', values: REGIMI_FISCALI, required: false })
  regimeFiscale?: RegimeFiscale;

  @FieldDefine({ description: 'default withholding rate (0, 4 or 20)', type: 'number', example: 4 })
  ritenutaType: number;

  @FieldDefine({ description: 'SDI recipient code', required: false })
  codiceDestinatario?: string;

  @FieldDefine({ description: 'PEC address', required: false })
  pec?: string;

  @FieldDefine({ description: 'default expense account code (mastro)', required: false })
  defaultExpenseAccountCode?: string;

  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;

  buildings?: { id: string; name: string }[];
}

// --- Public (for condomino role, no IBAN) ---

export class SupplierPublicDto {
  @FieldDefine({ description: 'supplier id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'company name', example: 'Idraulica Rossi Srl' })
  company: string;

  @FieldDefine({ description: 'contact person', example: 'Giuseppe Rossi' })
  contact: string;

  @FieldDefine({ description: 'email', format: 'email', example: 'info@idraulicarossi.it' })
  email: string;

  @FieldDefine({ description: 'phone', example: '+39 02 9876543' })
  phone: string;

  @FieldDefine({ description: 'partita iva', example: '12345678901' })
  piva: string;

  @FieldDefine({ description: 'service category', values: SUPPLIER_CATEGORIES })
  category: SupplierCategory;

  @FieldDefine({ description: 'average rating 1-5', type: 'float', required: false, example: 4.5 })
  rating?: number;

  @FieldDefine({ description: 'number of ratings received', type: 'number', example: 12 })
  ratingsCount: number;
}

// --- Ratings ---

export class UpsertSupplierRatingDto {
  @FieldDefine({ description: 'score 1..5', type: 'number', min: 1, max: 5, example: 4 })
  score: number;
}

export class SupplierRatingDistributionDto {
  @FieldDefine({ description: 'count of 1-star ratings', type: 'number' })
  '1': number;

  @FieldDefine({ description: 'count of 2-star ratings', type: 'number' })
  '2': number;

  @FieldDefine({ description: 'count of 3-star ratings', type: 'number' })
  '3': number;

  @FieldDefine({ description: 'count of 4-star ratings', type: 'number' })
  '4': number;

  @FieldDefine({ description: 'count of 5-star ratings', type: 'number' })
  '5': number;
}

export class SupplierRatingAggregateDto {
  @FieldDefine({ description: 'average score', type: 'float', example: 4.2 })
  average: number;

  @FieldDefine({ description: 'total ratings count', type: 'number', example: 12 })
  count: number;

  @FieldDefine({ description: 'distribution per score', type: SupplierRatingDistributionDto })
  distribution: SupplierRatingDistributionDto;
}

export class SupplierRatingItemDto {
  @FieldDefine({ description: 'rating id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'voter user id', format: 'uuid' })
  userId: string;

  @FieldDefine({ description: 'voter display name', example: 'Mario Rossi' })
  userName: string;

  @FieldDefine({ description: 'voter role', values: ['admin', 'staff', 'condomino'] as const })
  userRole: 'admin' | 'staff' | 'condomino';

  @FieldDefine({ description: 'score', type: 'number', example: 4 })
  score: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'last update', type: 'date' })
  updatedAt: string;
}

export class SupplierRatingsResponseDto {
  @FieldDefine({ description: 'aggregated stats', type: SupplierRatingAggregateDto })
  aggregate: SupplierRatingAggregateDto;

  @FieldDefine({ description: 'score given by the requesting user, if any', type: 'number', required: false })
  myScore?: number;

  @FieldDefine({
    description: 'individual ratings (only visible to admin/staff of the studio)',
    type: [SupplierRatingItemDto],
    required: false,
  })
  items?: SupplierRatingItemDto[];

  @FieldDefine({ description: 'true if the requesting condomino can vote this supplier', type: 'boolean' })
  canVote: boolean;
}

// --- Supplier Payment (transaction received) ---

export class SupplierPaymentDto {
  @FieldDefine({ description: 'transaction id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'payment date', type: 'date' })
  date: string;

  @FieldDefine({ description: 'amount in EUR', type: 'float', example: 320.5 })
  amount: number;

  @FieldDefine({ description: 'description', example: 'Riparazione impianto idraulico' })
  description: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Via Roma 15' })
  buildingName: string;
}

// --- Query ---

export class ListSuppliersQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by category', values: SUPPLIER_CATEGORIES, required: false })
  category?: SupplierCategory;

  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;
}

// --- Supplier Link Request (opt-in flow for existing supplier user) ---

export class SupplierLinkRequestResponseDto {
  @FieldDefine({ description: 'request id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'studio id that issued the request', format: 'uuid' })
  fromStudioId: string;

  @FieldDefine({ description: 'studio display name (denormalised)', example: 'Studio Rossi' })
  fromStudioName: string;

  @FieldDefine({ description: 'company name proposed by studio', example: 'Idraulica Rossi Srl' })
  company: string;

  @FieldDefine({ description: 'contact person', example: 'Giuseppe Rossi' })
  contact: string;

  @FieldDefine({ description: 'email pre-filled by studio', format: 'email' })
  email: string;

  @FieldDefine({ description: 'phone', example: '+39 02 9876543' })
  phone: string;

  @FieldDefine({ description: 'partita iva', example: '12345678901' })
  piva: string;

  @FieldDefine({ description: 'service category', values: SUPPLIER_CATEGORIES })
  category: SupplierCategory;

  @FieldDefine({ description: 'request status', values: SUPPLIER_LINK_STATUSES })
  status: SupplierLinkStatus;

  @FieldDefine({ description: 'creation date', type: 'date' })
  requestedAt: string;

  @FieldDefine({ description: 'expiration deadline', type: 'date' })
  expiresAt: string;

  @FieldDefine({ description: 'response date', type: 'date', required: false })
  respondedAt?: string;
}

export class ListSupplierLinkRequestsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by status', values: SUPPLIER_LINK_STATUSES, required: false })
  status?: SupplierLinkStatus;
}

export class SupplierLinkRequestSummaryDto {
  @FieldDefine({ description: 'count of pending link requests for the supplier', type: 'number', example: 2 })
  pendingCount: number;
}

export class SupplierCreateResultDto {
  @FieldDefine({
    description: 'outcome of POST /suppliers: either a new supplier or a pending link request',
    values: ['supplier', 'link_request'] as const,
  })
  kind: 'supplier' | 'link_request';

  @FieldDefine({ description: 'created supplier (when kind=supplier)', type: SupplierResponseDto, required: false })
  supplier?: SupplierResponseDto;

  @FieldDefine({
    description: 'created link request (when kind=link_request)',
    type: SupplierLinkRequestResponseDto,
    required: false,
  })
  linkRequest?: SupplierLinkRequestResponseDto;
}
