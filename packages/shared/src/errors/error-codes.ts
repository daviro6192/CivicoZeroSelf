// no enums — as const pattern

// --- error codes ---

export const ERROR_CODES = [
  // auth
  'INVALID_CREDENTIALS',
  'SESSION_REPLACED',
  'TOKEN_EXPIRED',
  'REFRESH_TOKEN_INVALID',
  'REFRESH_TOKEN_REUSED',
  'TWO_FA_REQUIRED',
  'TWO_FA_INVALID',
  'ACCOUNT_DISABLED',
  'ACCOUNT_PENDING_DELETION',
  'ACTIVATION_TOKEN_EXPIRED',
  'ACTIVATION_TOKEN_INVALID',
  'SESSION_LIMIT_REACHED',

  // consent / gdpr
  'CONSENT_REQUIRED',
  'POLICY_UPDATE_ACCEPTANCE_REQUIRED',
  'EXPORT_ALREADY_PENDING',
  'EXPORT_RATE_LIMITED',
  'DELETION_ALREADY_REQUESTED',

  // plan / billing
  'PLAN_UPGRADE_REQUIRED',
  'BUILDING_LIMIT_REACHED',
  'STAFF_LIMIT_REACHED',
  'STORAGE_LIMIT_REACHED',
  'SUBSCRIPTION_EXPIRED',
  'PAYMENT_FAILED',

  // ai
  'AI_QUOTA_EXCEEDED',
  'AI_PROCESSING_FAILED',
  'AI_SERVICE_UNAVAILABLE',

  // crud
  'VALIDATION_ERROR',
  'DUPLICATE_ENTRY',
  'RESOURCE_NOT_FOUND',
  'RESOURCE_IN_USE',
  'RESOURCE_IMMUTABLE',
  'FORBIDDEN_FIELD_MODIFICATION',

  // communication
  'COMMUNICATION_NOT_DRAFT',
  'EMAIL_SEND_FAILED',

  // file
  'FILE_TOO_LARGE',
  'FILE_TYPE_NOT_ALLOWED',
  'FILE_MIME_MISMATCH',

  // webhook
  'WEBHOOK_SIGNATURE_INVALID',

  // rate limiting
  'RATE_LIMITED',

  // generic
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

// --- error response type ---

export interface ErrorResponse {
  statusCode: number;
  error: string;
  code: ErrorCode;
  message: string;
  details?: Record<string, unknown> | Array<{ field: string; message: string }>;
  timestamp: string;
  path: string;
}
