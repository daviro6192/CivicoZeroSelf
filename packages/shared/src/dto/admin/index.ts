import { FieldDefine } from '../../decorators';
import {
  SUBSCRIPTION_STATUSES,
  SubscriptionStatus,
  PAYMENT_STATUSES,
  PaymentStatus,
  AI_OPERATION_TYPES,
  AiOperationType,
} from '../../types/enums';

// --- Admin Studio Response ---

export class AdminStudioResponseDto {
  @FieldDefine({ description: 'studio id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'studio name', example: 'Studio Rossi & Associati' })
  name: string;

  @FieldDefine({ description: 'city', example: 'Milano' })
  city: string;

  @FieldDefine({ description: 'plan name', example: 'Pro' })
  plan: string;

  @FieldDefine({ description: 'subscription status', values: SUBSCRIPTION_STATUSES, required: false })
  subscriptionStatus?: SubscriptionStatus;

  @FieldDefine({ description: 'number of buildings', type: 'number', example: 8 })
  buildingsCount: number;

  @FieldDefine({ description: 'number of condomini', type: 'number', example: 120 })
  condominiCount: number;

  @FieldDefine({ description: 'number of staff', type: 'number', example: 3 })
  staffCount: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Admin Dashboard ---

export class AdminDashboardDto {
  @FieldDefine({ description: 'total number of studios', type: 'number', example: 42 })
  totalStudios: number;

  @FieldDefine({ description: 'total number of users', type: 'number', example: 250 })
  totalUsers: number;

  @FieldDefine({ description: 'total number of buildings', type: 'number', example: 320 })
  totalBuildings: number;

  @FieldDefine({ description: 'active subscriptions count', type: 'number', example: 38 })
  activeSubscriptions: number;

  @FieldDefine({ description: 'total revenue in cents from paid payments', type: 'number', example: 150000 })
  revenue: number;
}

// --- Queue Response ---

export class QueueResponseDto {
  @FieldDefine({ description: 'queue name', example: 'email' })
  name: string;

  @FieldDefine({ description: 'jobs waiting in queue', type: 'number', example: 5 })
  waiting: number;

  @FieldDefine({ description: 'jobs currently processing', type: 'number', example: 2 })
  active: number;

  @FieldDefine({ description: 'completed jobs', type: 'number', example: 1240 })
  completed: number;

  @FieldDefine({ description: 'failed jobs', type: 'number', example: 3 })
  failed: number;

  @FieldDefine({ description: 'dead letter jobs', type: 'number', example: 1 })
  deadLetter: number;
}

// --- Queue Job Response ---

export class QueueJobResponseDto {
  @FieldDefine({ description: 'job id', example: '42' })
  id: string;

  @FieldDefine({ description: 'queue name', example: 'email' })
  queueName: string;

  @FieldDefine({ description: 'job status', example: 'completed' })
  status: string;

  @FieldDefine({ description: 'job payload', required: false })
  payload?: Record<string, unknown>;

  @FieldDefine({ description: 'attempt count', type: 'number', example: 1 })
  attempts: number;

  @FieldDefine({ description: 'error message if failed', required: false })
  error?: string;

  @FieldDefine({ description: 'processing duration in ms', type: 'number', required: false, example: 320 })
  duration?: number;

  @FieldDefine({ description: 'job created at', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'job completed at', type: 'date', required: false })
  completedAt?: string;
}

// --- System Metrics ---

export class SystemMetricsResponseDto {
  @FieldDefine({ description: 'cpu usage percentage', type: 'float', example: 23.5 })
  cpuUsage: number;

  @FieldDefine({ description: 'ram usage percentage', type: 'float', example: 65.2 })
  ramUsage: number;

  @FieldDefine({ description: 'disk usage percentage', type: 'float', example: 42.0 })
  diskUsage: number;

  @FieldDefine({ description: 'system uptime in seconds', type: 'number', example: 864000 })
  uptime: number;

  @FieldDefine({ description: 'database connection status', example: 'connected' })
  dbStatus: string;

  @FieldDefine({ description: 'redis connection status', example: 'connected' })
  redisStatus: string;

  @FieldDefine({ description: 'garage storage status', example: 'connected' })
  garageStatus: string;

  @FieldDefine({ description: 'app version', example: '1.0.0' })
  appVersion: string;

  @FieldDefine({ description: 'last deploy date', type: 'date', required: false })
  lastDeploy?: string;
}

// --- AI Quota Override ---

export class AiQuotaOverrideDto {
  @FieldDefine({ description: 'operation type to override', values: AI_OPERATION_TYPES })
  operationType: AiOperationType;

  @FieldDefine({ description: 'new monthly quota', type: 'number', min: 0, example: 200 })
  newQuota: number;

  @FieldDefine({ description: 'reason for override', required: false, maxLength: 500 })
  reason?: string;

  @FieldDefine({ description: 'effective from date (ISO)', type: 'date', required: false })
  effectiveFrom?: string;
}

export class AiQuotaOverrideResponseDto {
  @FieldDefine({ description: 'override id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'operation type', values: AI_OPERATION_TYPES })
  operationType: AiOperationType;

  @FieldDefine({ description: 'new quota', type: 'number' })
  newQuota: number;

  @FieldDefine({ description: 'effective from', type: 'date' })
  effectiveFrom: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Admin Activity Log ---

export class AdminActivityLogDto {
  @FieldDefine({ description: 'log entry id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'event timestamp', type: 'date' })
  timestamp: string;

  @FieldDefine({ description: 'action label', example: 'Plan updated' })
  action: string;

  @FieldDefine({ description: 'actor display name', example: 'System' })
  actor: string;

  @FieldDefine({ description: 'target description', example: 'Studio Rossi -> Pro' })
  target: string;

  @FieldDefine({ description: 'severity type', example: 'info' })
  type: string;
}

export class AdminActivityLogQueryDto {
  @FieldDefine({ description: 'max results', type: 'number', required: false, example: 50 })
  limit?: number;
}

// --- Admin Superuser invite ---

export class InviteSuperuserDto {
  @FieldDefine({ description: 'first name of the new superuser', minLength: 2, maxLength: 100, example: 'Mario' })
  firstName: string;

  @FieldDefine({ description: 'last name of the new superuser', minLength: 2, maxLength: 100, example: 'Rossi' })
  lastName: string;

  @FieldDefine({ description: 'email of the new superuser', format: 'email', example: 'mario@civicozero.app' })
  email: string;
}

export class AdminSuperuserDto {
  @FieldDefine({ description: 'user id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'first name', example: 'Mario' })
  firstName: string;

  @FieldDefine({ description: 'last name', example: 'Rossi' })
  lastName: string;

  @FieldDefine({ description: 'email', example: 'mario@civicozero.app' })
  email: string;

  @FieldDefine({ description: 'is account active', type: 'boolean' })
  isActive: boolean;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Admin Subscription ---

export class AdminSubscriptionDto {
  @FieldDefine({ description: 'subscription id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'studio name', example: 'Studio Rossi & Associati' })
  studioName: string;

  @FieldDefine({ description: 'plan name', example: 'Pro' })
  planName: string;

  @FieldDefine({ description: 'subscription status', values: SUBSCRIPTION_STATUSES })
  status: SubscriptionStatus;

  @FieldDefine({ description: 'current period end', type: 'date' })
  currentPeriodEnd: string;

  @FieldDefine({ description: 'plan price in euros (0 = free)', type: 'float', example: 29 })
  amount: number;
}

// --- Admin Payment ---

export class AdminPaymentDto {
  @FieldDefine({ description: 'payment id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'studio name', example: 'Studio Rossi & Associati' })
  studioName: string;

  @FieldDefine({ description: 'amount in cents', type: 'number', example: 2900 })
  amount: number;

  @FieldDefine({ description: 'currency code', example: 'eur' })
  currency: string;

  @FieldDefine({ description: 'payment status', values: PAYMENT_STATUSES })
  status: PaymentStatus;

  @FieldDefine({ description: 'paid date', type: 'date', required: false })
  paidAt?: string;

  @FieldDefine({ description: 'invoice id', required: false })
  invoiceId?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- AI Queue ---

export class AiQueueStatsDto {
  @FieldDefine({ description: 'pending jobs', type: 'number' })
  queued: number;

  @FieldDefine({ description: 'processing jobs', type: 'number' })
  processing: number;

  @FieldDefine({ description: 'completed jobs', type: 'number' })
  completed: number;

  @FieldDefine({ description: 'failed jobs', type: 'number' })
  failed: number;

  @FieldDefine({ description: 'dead letter jobs', type: 'number' })
  dead: number;
}

export class AiQueueJobDto {
  @FieldDefine({ description: 'job id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'operation type', example: 'documentAnalysis' })
  operationType: string;

  @FieldDefine({ description: 'job status', example: 'completed' })
  status: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'completion date', type: 'date', required: false })
  completedAt?: string;

  @FieldDefine({ description: 'duration in ms', type: 'number', required: false })
  durationMs?: number;

  @FieldDefine({ description: 'error message if failed', required: false })
  error?: string;
}

// --- Admin AI Usage ---

export class AdminAiUsageQueryDto {
  @FieldDefine({ description: 'billing month YYYY-MM (defaults to current)', required: false, example: '2026-04' })
  month?: string;
}

export class AdminAiUsageDto {
  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'studio name', example: 'Studio Rossi & Associati' })
  studioName: string;

  @FieldDefine({ description: 'studio plan name', example: 'Pro' })
  plan: string;

  @FieldDefine({ description: 'total operations used in month', type: 'number', example: 42 })
  operationsUsed: number;

  @FieldDefine({ description: 'total monthly quota across operations', type: 'number', example: 95 })
  quota: number;

  @FieldDefine({ description: 'total tokens consumed in month', type: 'number', example: 184200 })
  tokensConsumed: number;

  @FieldDefine({
    description: 'estimated total cost in USD (sum across operations)',
    type: 'float',
    example: 1.84,
  })
  costUsd: number;
}

// --- Breach Report ---

export class BreachReportDto {
  @FieldDefine({
    description: 'breach description',
    minLength: 10,
    maxLength: 2000,
    example: 'Unauthorized access detected on user data endpoint',
  })
  description: string;

  @FieldDefine({ description: 'type of data affected', example: 'personal data, financial data' })
  dataAffected: string;

  @FieldDefine({ description: 'estimated number of affected users', type: 'number', example: 50 })
  usersAffected: number;

  @FieldDefine({ description: 'severity level (low, medium, high, critical)', example: 'high' })
  severity: string;

  @FieldDefine({ description: 'remediation actions taken', required: false })
  remediationActions?: string;

  @FieldDefine({ description: 'authority notified date', type: 'date', required: false })
  notifiedAuthorityAt?: string;

  @FieldDefine({ description: 'users notified date', type: 'date', required: false })
  notifiedUsersAt?: string;

  @FieldDefine({ description: 'detection date', type: 'date' })
  detectedAt: string;
}

export * from './coupons';
export * from './ai-config';
