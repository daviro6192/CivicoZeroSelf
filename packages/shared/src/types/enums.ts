// no typescript enums — use 'as const' arrays + derived types
// eslint enforces: no-restricted-syntax TSEnumDeclaration

// --- auth ---

export const ROLES = ['admin', 'staff', 'condomino', 'supplier', 'superuser'] as const;
export type Role = (typeof ROLES)[number];

// --- plans ---

export const PLAN_PERIODS = ['month', 'year'] as const;
export type PlanPeriod = (typeof PLAN_PERIODS)[number];

export const SUBSCRIPTION_STATUSES = ['active', 'past_due', 'canceled', 'trialing'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const PAYMENT_STATUSES = ['paid', 'failed', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PLAN_MODULES = [
  'moduleFinance',
  'moduleDelinquency',
  'moduleAssemblies',
  'moduleAi',
  'moduleCommunications',
  'moduleTicketing',
  'moduleSmtpCustom',
] as const;
export type PlanModule = (typeof PLAN_MODULES)[number];

// --- buildings ---

export const HEATING_TYPES = ['centralizzato', 'autonomo'] as const;
export type HeatingType = (typeof HEATING_TYPES)[number];

export const BUILDING_ACCESS_REQUEST_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type BuildingAccessRequestStatus = (typeof BUILDING_ACCESS_REQUEST_STATUSES)[number];

export const UNIT_TYPES = [
  'appartamento',
  'unita_indipendente',
  'ufficio',
  'negozio',
  'magazzino',
  'box_auto',
  'cantina',
] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export const TITOLI = [
  'proprietario',
  'comproprietario',
  'nudo_proprietario',
  'usufruttuario',
  'affittuario',
  'comodatario',
] as const;
export type Titolo = (typeof TITOLI)[number];

export const NON_TENANT_TITOLI: readonly Titolo[] = [
  'proprietario',
  'comproprietario',
  'nudo_proprietario',
  'usufruttuario',
  'comodatario',
];

// titoli eligible for main owner / main tenant of a unit
export const MAIN_OWNER_TITOLI: readonly Titolo[] = ['proprietario', 'comproprietario'];
export const MAIN_TENANT_TITOLI: readonly Titolo[] = ['affittuario', 'comodatario'];

export const SHARING_METHODS = ['email', 'cartaceo'] as const;
export type SharingMethod = (typeof SHARING_METHODS)[number];

// --- finance ---

export const TRANSACTION_TYPES = ['entrata', 'uscita'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_SOURCES = ['supplier', 'building', 'third_party', 'studio'] as const;
export type TransactionSource = (typeof TRANSACTION_SOURCES)[number];

// Categorie suggerite per i movimenti (campo free-text, queste sono solo proposte UI).
export const SUGGESTED_TRANSACTION_CATEGORIES = [
  'energia_elettrica',
  'gas',
  'acqua',
  'riscaldamento',
  'pulizie',
  'manutenzioni',
  'ascensore',
  'assicurazione',
  'amministrazione',
  'giardinaggio',
  'fondo_riserva',
  'quote',
  'altro',
] as const;

export const TRANSACTION_CATEGORY_LABELS: Record<(typeof SUGGESTED_TRANSACTION_CATEGORIES)[number], string> = {
  energia_elettrica: 'Energia elettrica',
  gas: 'Gas',
  acqua: 'Acqua',
  riscaldamento: 'Riscaldamento',
  pulizie: 'Pulizie',
  manutenzioni: 'Manutenzioni',
  ascensore: 'Ascensore',
  assicurazione: 'Assicurazione',
  amministrazione: 'Amministrazione',
  giardinaggio: 'Giardinaggio',
  fondo_riserva: 'Fondo riserva',
  quote: 'Quote condominiali',
  altro: 'Altro',
};

export const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
export type Quarter = (typeof QUARTERS)[number];

export const RATE_STATUSES = ['paid', 'unpaid', 'partially_paid', 'due_soon'] as const;
export type RateStatus = (typeof RATE_STATUSES)[number];

export const BALANCE_SHEET_TYPES = ['consuntivo', 'preventivo'] as const;
export type BalanceSheetType = (typeof BALANCE_SHEET_TYPES)[number];

export const CREDIT_NOTE_TYPES = ['refund', 'adjustment', 'correction'] as const;
export type CreditNoteType = (typeof CREDIT_NOTE_TYPES)[number];

export const ANNUAL_REPORT_STATUSES = ['draft', 'approved'] as const;
export type AnnualReportStatus = (typeof ANNUAL_REPORT_STATUSES)[number];

export const ACCOUNT_TYPES = ['asset', 'liability', 'equity', 'income', 'expense'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  asset: 'Attività',
  liability: 'Passività',
  equity: 'Patrimonio netto',
  income: 'Ricavi',
  expense: 'Costi',
};

export const JOURNAL_SOURCE_TYPES = ['manual', 'rate', 'credit_note', 'reconciliation', 'opening'] as const;
export type JournalSourceType = (typeof JOURNAL_SOURCE_TYPES)[number];

export const JOURNAL_SOURCE_TYPE_LABELS: Record<JournalSourceType, string> = {
  manual: 'Manuale',
  rate: 'Rata',
  credit_note: 'Nota di credito',
  reconciliation: 'Riconciliazione',
  opening: 'Apertura',
};

export * from './fiscal';

// --- documents ---

export const DOCUMENT_CATEGORIES = [
  'regolamento',
  'bilancio',
  'verbale',
  'contratto',
  'certificazione',
  'assicurazione',
  'estratto_conto',
  'convocazione',
  'nomina',
  'ticket',
  'sicurezza',
  'altro',
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  regolamento: 'Regolamento',
  bilancio: 'Bilancio',
  verbale: 'Verbale',
  contratto: 'Contratto',
  certificazione: 'Certificazione',
  assicurazione: 'Assicurazione',
  estratto_conto: 'Estratto conto',
  convocazione: 'Convocazione',
  nomina: 'Nomina',
  ticket: 'Ticket',
  sicurezza: 'Sicurezza',
  altro: 'Altro',
};

// --- tickets ---

export const TICKET_CATEGORIES = ['disturbo', 'intervento', 'strutturale', 'documenti'] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_STATUSES = ['aperto', 'in_lavorazione', 'risolto'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ['alta', 'media', 'bassa'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

// --- maintenance ---

export const MAINTENANCE_STATUSES = ['in_attesa', 'programmata', 'in_corso', 'completato'] as const;
export type MaintenanceStatus = (typeof MAINTENANCE_STATUSES)[number];

export const MAINTENANCE_PRIORITIES = ['alta', 'media', 'bassa'] as const;
export type MaintenancePriority = (typeof MAINTENANCE_PRIORITIES)[number];

export const MAINTENANCE_CATEGORIES = [
  'idraulica',
  'elettrica',
  'edilizia',
  'pulizie',
  'ascensore',
  'giardinaggio',
  'elettricita',
  'gas',
  'acqua',
  'internet',
  'telefono',
  'altro',
] as const;
export type MaintenanceCategory = (typeof MAINTENANCE_CATEGORIES)[number];

export const MAINTENANCE_KINDS = ['intervento', 'fornitura'] as const;
export type MaintenanceKind = (typeof MAINTENANCE_KINDS)[number];

export const SUPPLY_CATEGORIES = ['elettricita', 'gas', 'acqua', 'internet', 'telefono', 'altro'] as const;
export type SupplyCategory = (typeof SUPPLY_CATEGORIES)[number];

export const INTERVENTO_CATEGORIES = [
  'idraulica',
  'elettrica',
  'edilizia',
  'pulizie',
  'ascensore',
  'giardinaggio',
  'altro',
] as const;

// --- suppliers ---

export const SUPPLIER_CATEGORIES = [
  'idraulica',
  'elettricista',
  'pulizie',
  'ascensori',
  'giardinaggio',
  'edilizia',
  'altro',
] as const;
export type SupplierCategory = (typeof SUPPLIER_CATEGORIES)[number];

export const SUPPLIER_LINK_STATUSES = ['pending', 'accepted', 'rejected', 'expired'] as const;
export type SupplierLinkStatus = (typeof SUPPLIER_LINK_STATUSES)[number];

// --- assemblies ---

export const ASSEMBLY_TYPES = ['ordinaria', 'straordinaria'] as const;
export type AssemblyType = (typeof ASSEMBLY_TYPES)[number];

export const ASSEMBLY_STATUSES = ['bozza', 'convocata', 'in_corso', 'conclusa', 'annullata', 'deserta'] as const;
export type AssemblyStatus = (typeof ASSEMBLY_STATUSES)[number];

export const CONVOCATION_TYPES = ['first', 'second'] as const;
export type ConvocationType = (typeof CONVOCATION_TYPES)[number];

export const ASSEMBLY_ATTACHMENT_KINDS = ['pre', 'post', 'verbale_firmato', 'altro'] as const;
export type AssemblyAttachmentKind = (typeof ASSEMBLY_ATTACHMENT_KINDS)[number];

export const MAINTENANCE_ATTACHMENT_TYPES = [
  'preventivo',
  'rapporto',
  'foto',
  'certificato',
  'fattura',
  'ricevuta',
  'altro',
] as const;
export type MaintenanceAttachmentType = (typeof MAINTENANCE_ATTACHMENT_TYPES)[number];

export const RSVP_STATUSES = ['confirmed', 'declined', 'maybe', 'no_response'] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

export const MAJORITY_TYPES = ['ordinaria', 'qualificata', 'speciale', 'unanime'] as const;
export type MajorityType = (typeof MAJORITY_TYPES)[number];

// --- communications ---

export const COMMUNICATION_STATUSES = ['draft', 'approved', 'queued', 'sent', 'cancelled'] as const;
export type CommunicationStatus = (typeof COMMUNICATION_STATUSES)[number];

export const RECIPIENT_STATUSES = ['pending', 'sent', 'failed'] as const;
export type RecipientStatus = (typeof RECIPIENT_STATUSES)[number];

// --- notifications ---

export const NOTIFICATION_TYPES = [
  'ticket',
  'rate',
  'assembly',
  'document',
  'payment',
  'delinquency',
  'communication',
  'maintenance',
  'building_access_request',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

// --- delinquency ---

export const DELINQUENCY_STATUSES = ['due_soon', 'delinquent', 'critical'] as const;
export type DelinquencyStatus = (typeof DELINQUENCY_STATUSES)[number];

// --- agenda ---

export const AGENDA_ITEM_TYPES = [
  'rate',
  'delinquency',
  'ticket',
  'assembly',
  'maintenance',
  'document',
  'communication',
] as const;
export type AgendaItemType = (typeof AGENDA_ITEM_TYPES)[number];

export const AGENDA_ITEM_STATUSES = ['pending', 'in_progress', 'scheduled'] as const;
export type AgendaItemStatus = (typeof AGENDA_ITEM_STATUSES)[number];

export const AGENDA_ITEM_PRIORITIES = ['alta', 'media', 'bassa'] as const;
export type AgendaItemPriority = (typeof AGENDA_ITEM_PRIORITIES)[number];

// --- email ---

export const EMAIL_JOB_STATUSES = ['queued', 'processing', 'sent', 'failed', 'dead'] as const;
export type EmailJobStatus = (typeof EMAIL_JOB_STATUSES)[number];

// --- gdpr ---

export const CONSENT_TYPES = [
  'privacy_policy',
  'terms_of_service',
  'marketing_email',
  'analytics',
  'data_processing',
] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

export const CONSENT_ACTIONS = ['granted', 'revoked'] as const;
export type ConsentAction = (typeof CONSENT_ACTIONS)[number];

export const POLICY_TYPES = ['privacy', 'terms', 'cookie'] as const;
export type PolicyType = (typeof POLICY_TYPES)[number];

export const DATA_ACCESS_ACTIONS = ['read', 'write', 'delete', 'export', 'business_action'] as const;
export type DataAccessAction = (typeof DATA_ACCESS_ACTIONS)[number];

// --- legal ---

export const LEGAL_DOCUMENT_TYPES = ['privacy_policy', 'terms_of_service', 'cookie_policy'] as const;
export type LegalDocumentType = (typeof LEGAL_DOCUMENT_TYPES)[number];

// --- ai ---

export const AI_OPERATION_TYPES = [
  'document_analysis',
  'bank_parsing',
  'balance_summary',
  'preventivo_summary',
  'bulk_import',
  'balance_import',
  'entity_extraction',
] as const;
export type AiOperationType = (typeof AI_OPERATION_TYPES)[number];

export const ENTITY_EXTRACTION_TYPES = ['invoice', 'balance_sheet', 'assembly'] as const;
export type EntityExtractionType = (typeof ENTITY_EXTRACTION_TYPES)[number];

// --- sorting ---

export const SORT_ORDERS = ['asc', 'desc'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];
