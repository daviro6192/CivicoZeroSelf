import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { LEGAL_DOCUMENT_TYPES, LegalDocumentType } from '../../types/enums';

// --- Legal Document Response ---

export class LegalDocumentResponseDto {
  @FieldDefine({ description: 'document type', values: LEGAL_DOCUMENT_TYPES })
  type: LegalDocumentType;

  @FieldDefine({ description: 'document version', example: '2.1' })
  version: string;

  @FieldDefine({ description: 'document content (html)', example: '<h1>Privacy Policy</h1><p>...</p>' })
  content: string;

  @FieldDefine({ description: 'publication date', type: 'date' })
  publishedAt: string;

  @FieldDefine({ description: 'last update date', type: 'date' })
  updatedAt: string;
}

// --- Legal Document CRUD ---

export class CreateLegalDocumentDto {
  @FieldDefine({ description: 'document type', values: LEGAL_DOCUMENT_TYPES })
  type: LegalDocumentType;

  @FieldDefine({ description: 'version string', minLength: 1, maxLength: 20, example: '2.1' })
  version: string;

  @FieldDefine({ description: 'document content (html)' })
  content: string;
}

export class UpdateLegalDocumentDto {
  @FieldDefine({ description: 'document content (html)', required: false })
  content?: string;

  @FieldDefine({ description: 'publication date override', type: 'date', required: false })
  publishedAt?: string;
}

export class ListLegalDocumentsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by type', values: LEGAL_DOCUMENT_TYPES, required: false })
  type?: LegalDocumentType;
}

// --- Sub-Processor Response ---

export class SubProcessorResponseDto {
  @FieldDefine({ description: 'sub-processor name', example: 'Stripe' })
  name: string;

  @FieldDefine({ description: 'purpose of data processing', example: 'Payment processing' })
  purpose: string;

  @FieldDefine({ description: 'country of operation', example: 'EU + US' })
  country: string;

  @FieldDefine({ description: 'dpa signing date', type: 'date', required: false })
  dpaSignedAt?: string;

  @FieldDefine({
    description: 'types of data processed',
    type: ['string'],
    example: ['payment data', 'email addresses'],
  })
  dataTypes: string[];

  @FieldDefine({
    description: 'link to privacy policy',
    format: 'url',
    required: false,
    example: 'https://stripe.com/privacy',
  })
  privacyPolicyUrl?: string;
}
