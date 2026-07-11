import { FieldDefine } from '../../decorators';
import { CONSENT_TYPES, ConsentType } from '../../types/enums';

// --- Create Consent Record (input) ---

export class CreateConsentRecordDto {
  @FieldDefine({ description: 'consent type', values: CONSENT_TYPES })
  consentType: ConsentType;

  @FieldDefine({ description: 'whether consent is granted', type: 'boolean', example: true })
  granted: boolean;

  @FieldDefine({ description: 'policy version accepted', minLength: 1, maxLength: 20, example: '2.1' })
  policyVersion: string;
}

// --- Consent Record ---

export class ConsentRecordDto {
  @FieldDefine({ description: 'consent record id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'consent type', values: CONSENT_TYPES })
  consentType: ConsentType;

  @FieldDefine({ description: 'whether consent is currently granted', type: 'boolean', example: true })
  granted: boolean;

  @FieldDefine({ description: 'policy version accepted', example: '2.1' })
  policyVersion: string;

  @FieldDefine({ description: 'ip address at time of consent', example: '192.168.1.1' })
  ipAddress: string;

  @FieldDefine({ description: 'user agent at time of consent', example: 'Chrome 120, macOS' })
  userAgent: string;

  @FieldDefine({ description: 'timestamp of consent action', type: 'date' })
  createdAt: string;
}

// --- Cookie Consent ---

export class CookieConsentDto {
  @FieldDefine({ description: 'necessary cookies (always true)', type: 'boolean', example: true })
  necessary: boolean;

  @FieldDefine({ description: 'analytics cookies accepted', type: 'boolean', example: false })
  analytics: boolean;

  @FieldDefine({ description: 'functional cookies accepted', type: 'boolean', example: true })
  functional: boolean;

  @FieldDefine({ description: 'marketing cookies accepted', type: 'boolean', example: false })
  marketing: boolean;
}

// --- Data Export Request ---

export class DataExportRequestDto {
  @FieldDefine({ description: 'export request id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'user id', format: 'uuid' })
  userId: string;

  @FieldDefine({ description: 'request timestamp', type: 'date' })
  requestedAt: string;

  @FieldDefine({ description: 'completion timestamp', type: 'date', required: false })
  completedAt?: string;

  @FieldDefine({ description: 'download url (temporary)', format: 'url', required: false })
  downloadUrl?: string;

  @FieldDefine({ description: 'download link expiry date', type: 'date', required: false })
  expiresAt?: string;

  @FieldDefine({ description: 'whether file was downloaded', type: 'boolean', example: false })
  downloaded: boolean;
}

// --- Deletion Request ---

export class DeletionRequestDto {
  @FieldDefine({ description: 'deletion request id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'user id', format: 'uuid' })
  userId: string;

  @FieldDefine({ description: 'request timestamp', type: 'date' })
  requestedAt: string;

  @FieldDefine({ description: 'email confirmation timestamp', type: 'date', required: false })
  confirmedAt?: string;

  @FieldDefine({ description: 'grace period end date', type: 'date', required: false })
  graceEndsAt?: string;

  @FieldDefine({ description: 'hard deletion completion date', type: 'date', required: false })
  completedAt?: string;

  @FieldDefine({
    description: 'data types retained for legal obligations',
    type: ['string'],
    required: false,
    example: ['financial_records'],
  })
  retainedDataTypes?: string[];
}
