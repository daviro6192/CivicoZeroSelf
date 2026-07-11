import type { PlanResponseDto, PlanConfigDto } from '@civicozero/shared/dto/plans';

const freeConfig: PlanConfigDto = {
  maxBuildings: 3,
  maxSessions: 1,
  maxStaff: 0,
  maxStorageMb: 500,
  maxCondomini: 50,
  maxUnits: 100,
  maxAssembliesPerYear: 4,
  maxMaintenancesPerMonth: 5,
  maxSuppliers: 5,
  maxCommunicationsPerMonth: 10,
  maxTemplates: 3,
  moduleFinance: false,
  moduleDelinquency: false,
  moduleAssemblies: false,
  moduleAi: false,
  moduleCommunications: false,
  moduleTicketing: false,
  moduleSmtpCustom: false,
  aiDocumentAnalysis: 0,
  aiBankParsing: 0,
  aiBalanceSummary: 0,
  aiPreventivoSummary: 0,
  aiBulkImport: 0,
  aiBalanceImport: 0,
  aiEntityExtraction: 0,
};

const proConfig: PlanConfigDto = {
  maxBuildings: 0,
  maxSessions: 0,
  maxStaff: 0,
  maxStorageMb: 0,
  maxCondomini: 9999,
  maxUnits: 9999,
  maxAssembliesPerYear: 9999,
  maxMaintenancesPerMonth: 9999,
  maxSuppliers: 9999,
  maxCommunicationsPerMonth: 9999,
  maxTemplates: 9999,
  moduleFinance: true,
  moduleDelinquency: true,
  moduleAssemblies: true,
  moduleAi: true,
  moduleCommunications: true,
  moduleTicketing: true,
  moduleSmtpCustom: true,
  aiDocumentAnalysis: 50,
  aiBankParsing: 20,
  aiBalanceSummary: 10,
  aiPreventivoSummary: 10,
  aiBulkImport: 5,
  aiBalanceImport: 5,
  aiEntityExtraction: 10,
};

export const plans: PlanResponseDto[] = [
  {
    id: 'plan_free',
    name: 'Freemium',
    price: 0,
    period: 'month',
    isPublic: true,
    isDefault: true,
    config: freeConfig,
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    id: 'plan_pro',
    name: 'Pro',
    price: 29,
    period: 'month',
    isPublic: true,
    isDefault: false,
    config: proConfig,
    stripeProductId: 'prod_mock_pro',
    stripePriceId: 'price_mock_pro_monthly',
    createdAt: '2025-01-01T00:00:00Z',
  },
];

// Feature list for pricing page display
interface PlanFeature {
  name: string;
  free: boolean;
  pro: boolean;
}

export const planFeatures: PlanFeature[] = [
  { name: 'Fino a 3 immobili', free: true, pro: true },
  { name: 'Gestione condomini base', free: true, pro: true },
  { name: 'Documenti (500 MB)', free: true, pro: true },
  { name: 'Ticketing', free: true, pro: true },
  { name: 'Dashboard base', free: true, pro: true },
  { name: 'Portale Condomino (Connect)', free: true, pro: true },
  { name: 'Manutenzioni base', free: true, pro: true },
  { name: '1 sessione attiva per utente', free: true, pro: true },
  { name: 'Immobili illimitati', free: false, pro: true },
  { name: 'Finanza completa', free: false, pro: true },
  { name: 'Gestione morosita', free: false, pro: true },
  { name: 'Assemblee con quorum', free: false, pro: true },
  { name: 'Agenda prioritizzata', free: false, pro: true },
  { name: 'Report avanzati', free: false, pro: true },
  { name: 'Comunicazioni email', free: false, pro: true },
  { name: 'Storage illimitato', free: false, pro: true },
  { name: 'AI - Analisi documenti', free: false, pro: true },
  { name: 'Sessioni illimitate', free: false, pro: true },
];
