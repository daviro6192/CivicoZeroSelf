import { FieldDefine } from '../../decorators';
import { PLAN_PERIODS, PlanPeriod } from '../../types/enums';

// --- Plan Config (defined before PlanResponseDto and CreatePlanDto) ---

export class PlanConfigDto {
  @FieldDefine({ description: 'max buildings allowed (0 = unlimited)', type: 'number', example: 3 })
  maxBuildings: number;

  @FieldDefine({ description: 'max simultaneous sessions', type: 'number', example: 1 })
  maxSessions: number;

  @FieldDefine({ description: 'max staff members (0 = unlimited)', type: 'number', example: 0 })
  maxStaff: number;

  @FieldDefine({ description: 'max storage in mb', type: 'number', example: 500 })
  maxStorageMb: number;

  @FieldDefine({ description: 'max condomini across all buildings', type: 'number', example: 100 })
  maxCondomini: number;

  @FieldDefine({ description: 'max units across all buildings', type: 'number', example: 200 })
  maxUnits: number;

  @FieldDefine({ description: 'max assemblies created per calendar year', type: 'number', example: 20 })
  maxAssembliesPerYear: number;

  @FieldDefine({ description: 'max maintenances created per calendar month', type: 'number', example: 30 })
  maxMaintenancesPerMonth: number;

  @FieldDefine({ description: 'max suppliers active', type: 'number', example: 50 })
  maxSuppliers: number;

  @FieldDefine({ description: 'max communications sent per calendar month', type: 'number', example: 100 })
  maxCommunicationsPerMonth: number;

  @FieldDefine({ description: 'max custom email templates', type: 'number', example: 10 })
  maxTemplates: number;

  @FieldDefine({ description: 'finance module enabled', type: 'boolean', example: false })
  moduleFinance: boolean;

  @FieldDefine({ description: 'delinquency module enabled', type: 'boolean', example: false })
  moduleDelinquency: boolean;

  @FieldDefine({ description: 'assemblies module enabled', type: 'boolean', example: false })
  moduleAssemblies: boolean;

  @FieldDefine({ description: 'ai module enabled', type: 'boolean', example: false })
  moduleAi: boolean;

  @FieldDefine({ description: 'communications module enabled', type: 'boolean', example: false })
  moduleCommunications: boolean;

  @FieldDefine({ description: 'ticketing module enabled', type: 'boolean', example: false })
  moduleTicketing: boolean;

  @FieldDefine({ description: 'custom smtp module enabled', type: 'boolean', example: false })
  moduleSmtpCustom: boolean;

  @FieldDefine({ description: 'ai quota: document analysis per month', type: 'number', example: 0 })
  aiDocumentAnalysis: number;

  @FieldDefine({ description: 'ai quota: bank parsing per month', type: 'number', example: 0 })
  aiBankParsing: number;

  @FieldDefine({ description: 'ai quota: balance summary per month', type: 'number', example: 0 })
  aiBalanceSummary: number;

  @FieldDefine({ description: 'ai quota: preventivo summary per month', type: 'number', example: 0 })
  aiPreventivoSummary: number;

  @FieldDefine({ description: 'ai quota: bulk import per month', type: 'number', example: 0 })
  aiBulkImport: number;

  @FieldDefine({ description: 'ai quota: balance import (pdf vision) per month', type: 'number', example: 0 })
  aiBalanceImport: number;

  @FieldDefine({
    description: 'ai quota: entity extraction (invoice/balance/assembly) per month',
    type: 'number',
    example: 0,
  })
  aiEntityExtraction: number;
}

// --- Plan Response ---

export class PlanResponseDto {
  @FieldDefine({ description: 'plan id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'plan display name', example: 'Pro' })
  name: string;

  @FieldDefine({ description: 'price in euros', type: 'float', example: 29.0 })
  price: number;

  @FieldDefine({ description: 'billing period', values: PLAN_PERIODS })
  period: PlanPeriod;

  @FieldDefine({ description: 'whether plan is visible on pricing page', type: 'boolean', example: true })
  isPublic: boolean;

  @FieldDefine({ description: 'whether this is the default plan for new signups', type: 'boolean', example: false })
  isDefault: boolean;

  @FieldDefine({ description: 'plan configuration (limits, modules, quotas)', type: PlanConfigDto })
  config: PlanConfigDto;

  @FieldDefine({ description: 'stripe product id', required: false })
  stripeProductId?: string;

  @FieldDefine({ description: 'stripe price id', required: false })
  stripePriceId?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Create Plan (super-admin) ---

export class CreatePlanDto {
  @FieldDefine({ description: 'plan name', minLength: 2, maxLength: 50, example: 'Enterprise' })
  name: string;

  @FieldDefine({ description: 'price in euros', type: 'float', min: 0, example: 99.0 })
  price: number;

  @FieldDefine({ description: 'billing period', values: PLAN_PERIODS })
  period: PlanPeriod;

  @FieldDefine({ description: 'visible on pricing page', type: 'boolean', example: true })
  isPublic: boolean;

  @FieldDefine({ description: 'default plan for new signups', type: 'boolean', example: false })
  isDefault: boolean;

  @FieldDefine({ description: 'plan configuration', type: PlanConfigDto })
  config: PlanConfigDto;
}

// --- Update Plan (super-admin) ---

export class UpdatePlanDto {
  @FieldDefine({ description: 'plan name', minLength: 2, maxLength: 50, required: false })
  name?: string;

  @FieldDefine({ description: 'price in euros', type: 'float', min: 0, required: false })
  price?: number;

  @FieldDefine({ description: 'billing period', values: PLAN_PERIODS, required: false })
  period?: PlanPeriod;

  @FieldDefine({ description: 'visible on pricing page', type: 'boolean', required: false })
  isPublic?: boolean;

  @FieldDefine({ description: 'default plan for new signups', type: 'boolean', required: false })
  isDefault?: boolean;

  @FieldDefine({ description: 'plan configuration', type: PlanConfigDto, required: false })
  config?: PlanConfigDto;
}
