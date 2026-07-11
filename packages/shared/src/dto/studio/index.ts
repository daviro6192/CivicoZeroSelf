import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { PlanConfigDto } from '../plans';
import { ROLES, Role, EMAIL_JOB_STATUSES, EmailJobStatus } from '../../types/enums';

// --- Update Studio ---

export class UpdateStudioDto {
  @FieldDefine({
    description: 'studio name',
    minLength: 2,
    maxLength: 150,
    required: false,
    example: 'Studio Rossi & Associati',
  })
  name?: string;

  @FieldDefine({ description: 'city', required: false, example: 'Milano' })
  city?: string;

  @FieldDefine({ description: 'full address', required: false, example: 'Via Dante 10, 20100 Milano' })
  address?: string;

  @FieldDefine({ description: 'studio phone', format: 'phone', required: false })
  phone?: string;

  @FieldDefine({ description: 'studio email', format: 'email', required: false })
  email?: string;

  @FieldDefine({ description: 'partita iva', required: false, example: '01234567890' })
  piva?: string;

  @FieldDefine({ description: 'codice fiscale', required: false })
  codiceFiscale?: string;

  @FieldDefine({ description: 'pec email', required: false })
  pec?: string;

  @FieldDefine({ description: 'website url', required: false })
  website?: string;

  @FieldDefine({ description: 'branding config (logo url, colors)', type: 'object', required: false })
  brandingConfig?: Record<string, unknown>;

  @FieldDefine({
    description: 'days after due date before sending automatic delinquency reminder',
    type: 'number',
    min: 1,
    max: 90,
    required: false,
    example: 7,
  })
  delinquencyReminderDays?: number;
}

// --- Studio Response ---

export class StudioResponseDto {
  @FieldDefine({ description: 'studio id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'studio name', example: 'Studio Rossi & Associati' })
  name: string;

  @FieldDefine({ description: 'city', example: 'Milano' })
  city: string;

  @FieldDefine({ description: 'address', required: false })
  address?: string;

  @FieldDefine({ description: 'phone', required: false })
  phone?: string;

  @FieldDefine({ description: 'email', required: false })
  email?: string;

  @FieldDefine({ description: 'partita iva', required: false, example: '01234567890' })
  piva?: string;

  @FieldDefine({ description: 'codice fiscale', required: false })
  codiceFiscale?: string;

  @FieldDefine({ description: 'pec email', required: false })
  pec?: string;

  @FieldDefine({ description: 'website url', required: false })
  website?: string;

  @FieldDefine({ description: 'current plan name', example: 'Pro' })
  plan: string;

  @FieldDefine({ description: 'branding config', required: false })
  brandingConfig?: Record<string, unknown>;

  @FieldDefine({
    description: 'days after due date before sending automatic delinquency reminder',
    type: 'number',
    example: 7,
  })
  delinquencyReminderDays: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- SMTP Config ---

export class SmtpConfigDto {
  @FieldDefine({ description: 'smtp host', required: false, example: 'smtp.sendgrid.net' })
  smtpHost?: string;

  @FieldDefine({ description: 'smtp port', type: 'number', required: false, example: 587 })
  smtpPort?: number;

  @FieldDefine({ description: 'smtp username', required: false, example: 'apikey' })
  smtpUser?: string;

  @FieldDefine({ description: 'smtp password (write-only, never returned)', required: false })
  smtpPassword?: string;

  @FieldDefine({
    description: 'sender email address',
    format: 'email',
    required: false,
    example: 'noreply@studiorossi.it',
  })
  senderEmail?: string;

  @FieldDefine({ description: 'sender display name', required: false, example: 'Studio Rossi' })
  senderName?: string;

  @FieldDefine({ description: 'use tls encryption', type: 'boolean', required: false, example: true })
  useTls?: boolean;
}

// --- SMTP Config Response ---

export class SmtpConfigResponseDto {
  @FieldDefine({ description: 'config id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'smtp host', required: false, example: 'smtp.sendgrid.net' })
  smtpHost?: string;

  @FieldDefine({ description: 'smtp port', type: 'number', required: false, example: 587 })
  smtpPort?: number;

  @FieldDefine({ description: 'smtp username', required: false, example: 'apikey' })
  smtpUser?: string;

  @FieldDefine({ description: 'whether an smtp password is configured', type: 'boolean', example: true })
  passwordSet: boolean;

  @FieldDefine({
    description: 'sender email address',
    format: 'email',
    required: false,
    example: 'noreply@studiorossi.it',
  })
  senderEmail?: string;

  @FieldDefine({ description: 'sender display name', required: false, example: 'Studio Rossi' })
  senderName?: string;

  @FieldDefine({ description: 'use tls encryption', type: 'boolean', required: false, example: true })
  useTls?: boolean;

  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'last update date', type: 'date' })
  updatedAt: string;
}

// --- Staff Invite ---

export class InviteStaffDto {
  @FieldDefine({ description: 'staff email', format: 'email', example: 'assistente@studiorossi.it' })
  email: string;

  @FieldDefine({ description: 'staff first name', minLength: 2, maxLength: 50, example: 'Anna' })
  firstName: string;

  @FieldDefine({ description: 'staff last name', minLength: 2, maxLength: 50, example: 'Verdi' })
  lastName: string;

  @FieldDefine({ description: 'assigned permissions', required: false })
  permissions?: Record<string, boolean>;
}

// --- Staff Response ---

export class StaffResponseDto {
  @FieldDefine({ description: 'staff user id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'first name', example: 'Anna' })
  firstName: string;

  @FieldDefine({ description: 'last name', example: 'Verdi' })
  lastName: string;

  @FieldDefine({ description: 'email', format: 'email', example: 'assistente@studiorossi.it' })
  email: string;

  @FieldDefine({ description: 'role', values: ROLES })
  role: Role;

  @FieldDefine({ description: 'account active', type: 'boolean', example: true })
  isActive: boolean;

  @FieldDefine({ description: 'assigned permissions', required: false })
  permissions?: Record<string, boolean>;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Studio Invite Condomino ---

export class StudioInviteCondominoDto {
  @FieldDefine({ description: 'first name', minLength: 2, maxLength: 50, example: 'Mario' })
  firstName: string;

  @FieldDefine({ description: 'last name', minLength: 2, maxLength: 50, example: 'Bianchi' })
  lastName: string;

  @FieldDefine({ description: 'email address', format: 'email', example: 'mario.bianchi@email.it' })
  email: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'send invite via email', type: 'boolean', example: true })
  sendEmail: boolean;

  @FieldDefine({ description: 'generate qr code activation link', type: 'boolean', required: false, example: false })
  generateQr?: boolean;
}

// --- Email Template ---

export class CreateEmailTemplateDto {
  @FieldDefine({ description: 'unique template slug', minLength: 2, maxLength: 80, example: 'sollecito_morosita' })
  slug: string;

  @FieldDefine({
    description: 'email subject',
    minLength: 2,
    maxLength: 200,
    example: 'Sollecito pagamento rate condominiali',
  })
  subject: string;

  @FieldDefine({ description: 'email body html' })
  body: string;

  @FieldDefine({
    description: 'available template variables',
    type: ['string'],
    required: false,
    example: ['{{nome}}', '{{importo}}', '{{immobile}}'],
  })
  variables?: string[];
}

export class UpdateEmailTemplateDto {
  @FieldDefine({ description: 'email subject', minLength: 2, maxLength: 200, required: false })
  subject?: string;

  @FieldDefine({ description: 'email body html', required: false })
  body?: string;

  @FieldDefine({ description: 'available template variables', type: ['string'], required: false })
  variables?: string[];
}

export class EmailTemplateResponseDto {
  @FieldDefine({ description: 'template id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'template slug', example: 'sollecito_morosita' })
  slug: string;

  @FieldDefine({ description: 'email subject', example: 'Sollecito pagamento rate condominiali' })
  subject: string;

  @FieldDefine({ description: 'email body html' })
  body: string;

  @FieldDefine({
    description: 'available template variables',
    type: ['string'],
    example: ['{{nome}}', '{{importo}}', '{{immobile}}'],
  })
  variables: string[];

  @FieldDefine({ description: 'last update date', type: 'date' })
  updatedAt: string;
}

// --- Email Job ---

export class ListEmailJobsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by status', values: EMAIL_JOB_STATUSES, required: false })
  status?: EmailJobStatus;

  @FieldDefine({ description: 'filter by template slug', required: false })
  templateSlug?: string;

  @FieldDefine({ description: 'filter from date', type: 'date', required: false })
  from?: string;

  @FieldDefine({ description: 'filter to date', type: 'date', required: false })
  to?: string;
}

export class EmailJobResponseDto {
  @FieldDefine({ description: 'email job id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'recipient email', format: 'email', example: 'mario.bianchi@email.it' })
  recipientEmail: string;

  @FieldDefine({ description: 'template slug', example: 'sollecito_morosita' })
  templateSlug: string;

  @FieldDefine({ description: 'delivery status', values: EMAIL_JOB_STATUSES })
  status: EmailJobStatus;

  @FieldDefine({ description: 'delivery attempts', type: 'number', example: 1 })
  attempts: number;

  @FieldDefine({ description: 'last error message', required: false })
  lastError?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'sent date', type: 'date', required: false })
  sentAt?: string;
}

export class EmailQueueStatsDto {
  @FieldDefine({ description: 'total queued jobs', type: 'number' })
  queued: number;

  @FieldDefine({ description: 'total processing jobs', type: 'number' })
  processing: number;

  @FieldDefine({ description: 'total sent jobs', type: 'number' })
  sent: number;

  @FieldDefine({ description: 'total failed jobs', type: 'number' })
  failed: number;

  @FieldDefine({ description: 'total dead letter jobs', type: 'number' })
  dead: number;
}

// --- Storage Quota ---

export class StorageQuotaDto {
  @FieldDefine({ description: 'storage used in megabytes', type: 'number', example: 320.5 })
  usedMb: number;

  @FieldDefine({ description: 'max storage allowed in megabytes', type: 'number', example: 500 })
  maxMb: number;

  @FieldDefine({ description: 'percentage used (0-100)', type: 'number', example: 64.1 })
  percentageUsed: number;

  @FieldDefine({
    description: 'percentage threshold above which the FE should warn the user',
    type: 'number',
    example: 80,
  })
  warningThreshold: number;
}

// --- Plan Features (single source of truth for FE gating) ---

export class StudioPlanFeaturesDto {
  @FieldDefine({ description: 'plan id', format: 'uuid' })
  planId: string;

  @FieldDefine({ description: 'plan display name', example: 'Pro' })
  planName: string;

  @FieldDefine({ description: 'plan limits, modules and quotas', type: PlanConfigDto })
  config: PlanConfigDto;
}
