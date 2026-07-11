-- CreateEnum
CREATE TYPE "Role" AS ENUM ('admin', 'staff', 'condomino', 'supplier', 'superuser');

-- CreateEnum
CREATE TYPE "PlanPeriod" AS ENUM ('month', 'year');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('active', 'past_due', 'canceled', 'trialing');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('paid', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "HeatingType" AS ENUM ('centralizzato', 'autonomo');

-- CreateEnum
CREATE TYPE "UnitType" AS ENUM ('appartamento', 'attico', 'monolocale', 'commerciale', 'garage');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('entrata', 'uscita');

-- CreateEnum
CREATE TYPE "TransactionSource" AS ENUM ('supplier', 'building', 'third_party', 'studio');

-- CreateEnum
CREATE TYPE "Quarter" AS ENUM ('Q1', 'Q2', 'Q3', 'Q4');

-- CreateEnum
CREATE TYPE "RateStatus" AS ENUM ('paid', 'unpaid', 'partially_paid', 'due_soon');

-- CreateEnum
CREATE TYPE "BalanceSheetType" AS ENUM ('consuntivo', 'preventivo');

-- CreateEnum
CREATE TYPE "CreditNoteType" AS ENUM ('refund', 'adjustment', 'correction');

-- CreateEnum
CREATE TYPE "AnnualReportStatus" AS ENUM ('draft', 'approved');

-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('regolamento', 'bilancio', 'verbale', 'contratto', 'certificazione', 'assicurazione', 'estratto_conto', 'convocazione', 'altro');

-- CreateEnum
CREATE TYPE "TicketCategory" AS ENUM ('disturbo', 'manutenzione', 'strutturale', 'documenti');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('aperto', 'in_lavorazione', 'risolto', 'completato');

-- CreateEnum
CREATE TYPE "TicketPriority" AS ENUM ('alta', 'media', 'bassa');

-- CreateEnum
CREATE TYPE "MaintenanceStatus" AS ENUM ('in_attesa', 'programmata', 'in_corso', 'completato');

-- CreateEnum
CREATE TYPE "MaintenancePriority" AS ENUM ('alta', 'media', 'bassa');

-- CreateEnum
CREATE TYPE "MaintenanceCategory" AS ENUM ('idraulica', 'elettrica', 'edilizia', 'pulizie', 'ascensore', 'giardinaggio', 'altro');

-- CreateEnum
CREATE TYPE "SupplierCategory" AS ENUM ('idraulica', 'elettricista', 'pulizie', 'ascensori', 'giardinaggio', 'edilizia', 'altro');

-- CreateEnum
CREATE TYPE "AssemblyType" AS ENUM ('ordinaria', 'straordinaria');

-- CreateEnum
CREATE TYPE "AssemblyStatus" AS ENUM ('bozza', 'convocata', 'in_corso', 'conclusa');

-- CreateEnum
CREATE TYPE "ConvocationType" AS ENUM ('first', 'second');

-- CreateEnum
CREATE TYPE "RsvpStatus" AS ENUM ('confirmed', 'declined', 'maybe', 'no_response');

-- CreateEnum
CREATE TYPE "CommunicationStatus" AS ENUM ('draft', 'approved', 'queued', 'sent', 'cancelled');

-- CreateEnum
CREATE TYPE "RecipientStatus" AS ENUM ('pending', 'sent', 'failed');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('ticket', 'rate', 'assembly', 'document', 'payment', 'delinquency', 'communication', 'maintenance');

-- CreateEnum
CREATE TYPE "DelinquencyStatus" AS ENUM ('due_soon', 'delinquent', 'critical');

-- CreateEnum
CREATE TYPE "AgendaItemType" AS ENUM ('rate', 'delinquency', 'ticket', 'assembly', 'maintenance', 'document', 'communication');

-- CreateEnum
CREATE TYPE "AgendaItemStatus" AS ENUM ('pending', 'in_progress', 'scheduled');

-- CreateEnum
CREATE TYPE "AgendaItemPriority" AS ENUM ('alta', 'media', 'bassa');

-- CreateEnum
CREATE TYPE "EmailJobStatus" AS ENUM ('queued', 'processing', 'sent', 'failed', 'dead');

-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('privacy_policy', 'terms_of_service', 'marketing_email', 'analytics', 'data_processing');

-- CreateEnum
CREATE TYPE "ConsentAction" AS ENUM ('granted', 'revoked');

-- CreateEnum
CREATE TYPE "PolicyType" AS ENUM ('privacy', 'terms', 'cookie');

-- CreateEnum
CREATE TYPE "DataAccessAction" AS ENUM ('read', 'write', 'delete', 'export', 'business_action');

-- CreateEnum
CREATE TYPE "LegalDocumentType" AS ENUM ('privacy_policy', 'terms_of_service', 'cookie_policy');

-- CreateEnum
CREATE TYPE "AiOperationType" AS ENUM ('document_analysis', 'bank_parsing', 'balance_summary', 'preventivo_summary', 'bulk_import');

-- CreateTable
CREATE TABLE "ai_usages" (
    "id" UUID NOT NULL,
    "studio_id" UUID NOT NULL,
    "month" TEXT NOT NULL,
    "operation_type" "AiOperationType" NOT NULL,
    "used" INTEGER NOT NULL DEFAULT 0,
    "limit" INTEGER NOT NULL,
    "tokens_used" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ai_usages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_jobs" (
    "id" UUID NOT NULL,
    "operation_type" "AiOperationType" NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "step" TEXT,
    "result" JSONB,
    "error" TEXT,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "phone" TEXT,
    "codice_fiscale" TEXT,
    "role" "Role" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "totp_enabled" BOOLEAN NOT NULL DEFAULT false,
    "totp_secret" TEXT,
    "email_2fa_enabled" BOOLEAN NOT NULL DEFAULT false,
    "onboarding_completed" BOOLEAN NOT NULL DEFAULT false,
    "onboarding_checklist" JSONB,
    "activation_token" TEXT,
    "reset_token" TEXT,
    "reset_token_expires_at" TIMESTAMP(3),
    "studio_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "ip" TEXT NOT NULL,
    "user_agent" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "last_active" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "passkeys" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "credential_id" TEXT NOT NULL,
    "public_key" BYTEA NOT NULL,
    "counter" BIGINT NOT NULL DEFAULT 0,
    "device_type" TEXT NOT NULL,
    "backed_up" BOOLEAN NOT NULL DEFAULT false,
    "transports" TEXT[],
    "name" TEXT NOT NULL DEFAULT 'Passkey',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "passkeys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "buildings" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "cap" VARCHAR(5) NOT NULL,
    "cf" TEXT,
    "iban" TEXT,
    "floors" INTEGER NOT NULL,
    "units_count" INTEGER NOT NULL,
    "elevator" BOOLEAN NOT NULL DEFAULT false,
    "heating" "HeatingType" NOT NULL,
    "year_built" INTEGER,
    "fiscal_year_start_month" INTEGER NOT NULL DEFAULT 1,
    "late_interest_rate" DECIMAL(5,2),
    "balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "reserve_fund" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "delinquency_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "studio_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "buildings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "units" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "floor" INTEGER NOT NULL,
    "number" TEXT NOT NULL,
    "type" "UnitType" NOT NULL,
    "sqm" DECIMAL(8,2) NOT NULL,
    "millesimi" DECIMAL(8,4) NOT NULL,
    "foglio" TEXT,
    "particella" TEXT,
    "subalterno" TEXT,
    "categoria_catastale" TEXT,
    "rendita_catastale" DECIMAL(10,2),
    "condomino_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "condomini" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "phone" TEXT,
    "codice_fiscale" TEXT,
    "date_of_birth" TEXT,
    "place_of_birth" TEXT,
    "residenza" TEXT,
    "titolo" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "building_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "condomini_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id" UUID NOT NULL,
    "company" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "piva" TEXT NOT NULL,
    "iban" TEXT,
    "address" TEXT,
    "category" "SupplierCategory" NOT NULL,
    "rating" DECIMAL(3,2),
    "jobs_completed" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "studio_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_requests" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "ip" TEXT,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "type" "TransactionType" NOT NULL,
    "category" TEXT NOT NULL,
    "source" "TransactionSource" NOT NULL,
    "net_amount" DECIMAL(12,2),
    "vat_rate" DECIMAL(5,2),
    "vat_amount" DECIMAL(12,2),
    "building_id" UUID NOT NULL,
    "supplier_id" UUID,
    "condomino_id" UUID,
    "maintenance_id" UUID,
    "rate_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rates" (
    "id" UUID NOT NULL,
    "condomino_id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "quarter" "Quarter" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "paid_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "late_interest_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "due_date" DATE NOT NULL,
    "status" "RateStatus" NOT NULL DEFAULT 'unpaid',
    "paid_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "balance_sheets" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "type" "BalanceSheetType" NOT NULL,
    "total" DECIMAL(12,2) NOT NULL,
    "uploaded_by" UUID NOT NULL,
    "ai_summary" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "balance_sheets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "balance_sheet_lines" (
    "id" UUID NOT NULL,
    "balance_sheet_id" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "balance_sheet_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_notes" (
    "id" UUID NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "description" TEXT NOT NULL,
    "type" "CreditNoteType" NOT NULL,
    "condomino_id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "rate_id" UUID,
    "transaction_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "annual_reports" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "status" "AnnualReportStatus" NOT NULL DEFAULT 'draft',
    "total_income" DECIMAL(12,2) NOT NULL,
    "total_expenses" DECIMAL(12,2) NOT NULL,
    "balance" DECIMAL(12,2) NOT NULL,
    "explanatory_notes" TEXT,
    "ai_summary" TEXT,
    "assembly_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "annual_report_expense_categories" (
    "id" UUID NOT NULL,
    "annual_report_id" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "annual_report_expense_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_records" (
    "id" UUID NOT NULL,
    "consent_type" "ConsentType" NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "policy_version" TEXT NOT NULL,
    "ip_address" TEXT NOT NULL,
    "user_agent" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_export_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "completed_at" TIMESTAMP(3),
    "download_url" TEXT,
    "expires_at" TIMESTAMP(3),
    "downloaded" BOOLEAN NOT NULL DEFAULT false,
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "data_export_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deletion_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "confirmed_at" TIMESTAMP(3),
    "grace_ends_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "retained_data_types" TEXT[],
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deletion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_access_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action" "DataAccessAction" NOT NULL,
    "resource" TEXT NOT NULL,
    "details" JSONB,
    "ip" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "data_access_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_documents" (
    "id" UUID NOT NULL,
    "type" "LegalDocumentType" NOT NULL,
    "version" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "legal_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tickets" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "TicketCategory" NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'aperto',
    "priority" "TicketPriority" NOT NULL DEFAULT 'media',
    "building_id" UUID NOT NULL,
    "condomino_id" UUID NOT NULL,
    "assigned_to_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_messages" (
    "id" UUID NOT NULL,
    "ticket_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ticket_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenances" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "category" "MaintenanceCategory" NOT NULL,
    "status" "MaintenanceStatus" NOT NULL DEFAULT 'in_attesa',
    "priority" "MaintenancePriority" NOT NULL DEFAULT 'media',
    "cost" DECIMAL(12,2),
    "description" TEXT,
    "notes" TEXT,
    "scheduled_date" DATE,
    "completed_date" DATE,
    "building_id" UUID NOT NULL,
    "supplier_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maintenances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assemblies" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "type" "AssemblyType" NOT NULL,
    "status" "AssemblyStatus" NOT NULL DEFAULT 'bozza',
    "date" DATE NOT NULL,
    "time" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "first_call" TIMESTAMPTZ,
    "second_call" TIMESTAMPTZ,
    "convocation" "ConvocationType",
    "convocation_date" DATE,
    "total_millesimi" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "present_millesimi" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "quorum_required" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "quorum_reached" BOOLEAN NOT NULL DEFAULT false,
    "president_id" UUID,
    "secretary_id" UUID,
    "annual_report_id" UUID,
    "building_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assemblies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assembly_agenda_items" (
    "id" UUID NOT NULL,
    "assembly_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL,
    "document_id" UUID,

    CONSTRAINT "assembly_agenda_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assembly_participants" (
    "id" UUID NOT NULL,
    "assembly_id" UUID NOT NULL,
    "condomino_id" UUID NOT NULL,
    "millesimi" DECIMAL(8,4) NOT NULL,
    "present" BOOLEAN NOT NULL DEFAULT false,
    "delegate_to_id" UUID,
    "rsvp_status" "RsvpStatus" NOT NULL DEFAULT 'no_response',

    CONSTRAINT "assembly_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assembly_resolutions" (
    "id" UUID NOT NULL,
    "assembly_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "majority_type" TEXT NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "votes_for" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "votes_against" DECIMAL(10,4) NOT NULL DEFAULT 0,

    CONSTRAINT "assembly_resolutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communications" (
    "id" UUID NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "CommunicationStatus" NOT NULL DEFAULT 'draft',
    "sent_date" TIMESTAMP(3),
    "attachment_ids" TEXT[],
    "building_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_recipients" (
    "id" UUID NOT NULL,
    "communication_id" UUID NOT NULL,
    "condomino_id" UUID NOT NULL,
    "status" "RecipientStatus" NOT NULL DEFAULT 'pending',

    CONSTRAINT "communication_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "link" TEXT,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "notification_type" "NotificationType" NOT NULL,
    "channel_app" BOOLEAN NOT NULL DEFAULT true,
    "channel_email" BOOLEAN NOT NULL DEFAULT true,
    "channel_sms" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delinquencies" (
    "id" UUID NOT NULL,
    "total_owed" DECIMAL(12,2) NOT NULL,
    "months_overdue" INTEGER NOT NULL,
    "status" "DelinquencyStatus" NOT NULL,
    "last_payment_date" DATE,
    "notifications_sent" INTEGER NOT NULL DEFAULT 0,
    "last_notification_date" TIMESTAMP(3),
    "unpaid_rates_count" INTEGER NOT NULL DEFAULT 0,
    "condomino_id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "delinquencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "category" "DocumentCategory" NOT NULL,
    "type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "s3_key" TEXT NOT NULL,
    "notes" TEXT,
    "tags" TEXT[],
    "ai_category" TEXT,
    "ai_confidence" INTEGER,
    "building_id" UUID NOT NULL,
    "uploaded_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plans" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "period" "PlanPeriod" NOT NULL,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "stripe_product_id" TEXT,
    "stripe_price_id" TEXT,
    "max_buildings" INTEGER NOT NULL DEFAULT 5,
    "max_sessions" INTEGER NOT NULL DEFAULT 3,
    "max_staff" INTEGER NOT NULL DEFAULT 2,
    "max_storage_mb" INTEGER NOT NULL DEFAULT 500,
    "module_finance" BOOLEAN NOT NULL DEFAULT false,
    "module_delinquency" BOOLEAN NOT NULL DEFAULT false,
    "module_assemblies" BOOLEAN NOT NULL DEFAULT false,
    "module_ai" BOOLEAN NOT NULL DEFAULT false,
    "module_communications" BOOLEAN NOT NULL DEFAULT false,
    "module_ticketing" BOOLEAN NOT NULL DEFAULT false,
    "ai_document_analysis" INTEGER NOT NULL DEFAULT 0,
    "ai_bank_parsing" INTEGER NOT NULL DEFAULT 0,
    "ai_balance_summary" INTEGER NOT NULL DEFAULT 0,
    "ai_preventivo_summary" INTEGER NOT NULL DEFAULT 0,
    "ai_bulk_import" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "studios" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "branding_config" JSONB,
    "plan_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "studios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "studio_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'active',
    "stripe_subscription_id" TEXT,
    "current_period_start" TIMESTAMP(3) NOT NULL,
    "current_period_end" TIMESTAMP(3) NOT NULL,
    "cancel_at" TIMESTAMP(3),
    "canceled_at" TIMESTAMP(3),
    "in_grace_period" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "subscription_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'eur',
    "status" "PaymentStatus" NOT NULL,
    "stripe_invoice_id" TEXT,
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "smtp_configs" (
    "id" UUID NOT NULL,
    "smtp_host" TEXT,
    "smtp_port" INTEGER,
    "smtp_user" TEXT,
    "smtp_password" TEXT,
    "sender_email" TEXT,
    "sender_name" TEXT,
    "use_tls" BOOLEAN NOT NULL DEFAULT true,
    "studio_id" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "smtp_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_templates" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "variables" TEXT[],
    "studio_id" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_jobs" (
    "id" UUID NOT NULL,
    "recipient_email" TEXT NOT NULL,
    "template_slug" TEXT NOT NULL,
    "payload" JSONB,
    "status" "EmailJobStatus" NOT NULL DEFAULT 'queued',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ai_usages_studio_id_month_operation_type_key" ON "ai_usages"("studio_id", "month", "operation_type");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_studio_id_idx" ON "users"("studio_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_token_idx" ON "sessions"("token");

-- CreateIndex
CREATE UNIQUE INDEX "passkeys_credential_id_key" ON "passkeys"("credential_id");

-- CreateIndex
CREATE INDEX "passkeys_user_id_idx" ON "passkeys"("user_id");

-- CreateIndex
CREATE INDEX "buildings_studio_id_idx" ON "buildings"("studio_id");

-- CreateIndex
CREATE INDEX "buildings_city_idx" ON "buildings"("city");

-- CreateIndex
CREATE INDEX "units_building_id_idx" ON "units"("building_id");

-- CreateIndex
CREATE INDEX "units_condomino_id_idx" ON "units"("condomino_id");

-- CreateIndex
CREATE UNIQUE INDEX "units_building_id_number_key" ON "units"("building_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "condomini_user_id_key" ON "condomini"("user_id");

-- CreateIndex
CREATE INDEX "condomini_building_id_idx" ON "condomini"("building_id");

-- CreateIndex
CREATE INDEX "suppliers_studio_id_idx" ON "suppliers"("studio_id");

-- CreateIndex
CREATE INDEX "contact_requests_email_idx" ON "contact_requests"("email");

-- CreateIndex
CREATE INDEX "contact_requests_created_at_idx" ON "contact_requests"("created_at");

-- CreateIndex
CREATE INDEX "transactions_building_id_idx" ON "transactions"("building_id");

-- CreateIndex
CREATE INDEX "transactions_date_idx" ON "transactions"("date");

-- CreateIndex
CREATE INDEX "transactions_type_idx" ON "transactions"("type");

-- CreateIndex
CREATE INDEX "transactions_is_active_idx" ON "transactions"("is_active");

-- CreateIndex
CREATE INDEX "rates_building_id_idx" ON "rates"("building_id");

-- CreateIndex
CREATE INDEX "rates_status_idx" ON "rates"("status");

-- CreateIndex
CREATE INDEX "rates_due_date_idx" ON "rates"("due_date");

-- CreateIndex
CREATE UNIQUE INDEX "rates_condomino_id_year_quarter_key" ON "rates"("condomino_id", "year", "quarter");

-- CreateIndex
CREATE UNIQUE INDEX "balance_sheets_building_id_year_type_key" ON "balance_sheets"("building_id", "year", "type");

-- CreateIndex
CREATE INDEX "credit_notes_condomino_id_idx" ON "credit_notes"("condomino_id");

-- CreateIndex
CREATE UNIQUE INDEX "annual_reports_building_id_year_key" ON "annual_reports"("building_id", "year");

-- CreateIndex
CREATE INDEX "consent_records_user_id_idx" ON "consent_records"("user_id");

-- CreateIndex
CREATE INDEX "data_export_requests_user_id_idx" ON "data_export_requests"("user_id");

-- CreateIndex
CREATE INDEX "deletion_requests_user_id_idx" ON "deletion_requests"("user_id");

-- CreateIndex
CREATE INDEX "data_access_logs_user_id_idx" ON "data_access_logs"("user_id");

-- CreateIndex
CREATE INDEX "data_access_logs_created_at_idx" ON "data_access_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "legal_documents_type_version_key" ON "legal_documents"("type", "version");

-- CreateIndex
CREATE INDEX "tickets_building_id_idx" ON "tickets"("building_id");

-- CreateIndex
CREATE INDEX "tickets_status_idx" ON "tickets"("status");

-- CreateIndex
CREATE INDEX "ticket_messages_ticket_id_idx" ON "ticket_messages"("ticket_id");

-- CreateIndex
CREATE INDEX "maintenances_building_id_idx" ON "maintenances"("building_id");

-- CreateIndex
CREATE INDEX "maintenances_status_idx" ON "maintenances"("status");

-- CreateIndex
CREATE INDEX "assemblies_building_id_idx" ON "assemblies"("building_id");

-- CreateIndex
CREATE UNIQUE INDEX "assembly_participants_assembly_id_condomino_id_key" ON "assembly_participants"("assembly_id", "condomino_id");

-- CreateIndex
CREATE INDEX "communications_building_id_idx" ON "communications"("building_id");

-- CreateIndex
CREATE UNIQUE INDEX "communication_recipients_communication_id_condomino_id_key" ON "communication_recipients"("communication_id", "condomino_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");

-- CreateIndex
CREATE INDEX "notifications_read_idx" ON "notifications"("read");

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_user_id_notification_type_key" ON "notification_preferences"("user_id", "notification_type");

-- CreateIndex
CREATE INDEX "delinquencies_building_id_idx" ON "delinquencies"("building_id");

-- CreateIndex
CREATE INDEX "delinquencies_status_idx" ON "delinquencies"("status");

-- CreateIndex
CREATE UNIQUE INDEX "delinquencies_condomino_id_building_id_key" ON "delinquencies"("condomino_id", "building_id");

-- CreateIndex
CREATE INDEX "documents_building_id_idx" ON "documents"("building_id");

-- CreateIndex
CREATE INDEX "documents_category_idx" ON "documents"("category");

-- CreateIndex
CREATE UNIQUE INDEX "plans_name_key" ON "plans"("name");

-- CreateIndex
CREATE UNIQUE INDEX "plans_stripe_product_id_key" ON "plans"("stripe_product_id");

-- CreateIndex
CREATE UNIQUE INDEX "plans_stripe_price_id_key" ON "plans"("stripe_price_id");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_stripe_subscription_id_key" ON "subscriptions"("stripe_subscription_id");

-- CreateIndex
CREATE INDEX "subscriptions_studio_id_idx" ON "subscriptions"("studio_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_stripe_invoice_id_key" ON "payments"("stripe_invoice_id");

-- CreateIndex
CREATE INDEX "payments_subscription_id_idx" ON "payments"("subscription_id");

-- CreateIndex
CREATE UNIQUE INDEX "smtp_configs_studio_id_key" ON "smtp_configs"("studio_id");

-- CreateIndex
CREATE UNIQUE INDEX "email_templates_studio_id_slug_key" ON "email_templates"("studio_id", "slug");

-- CreateIndex
CREATE INDEX "email_jobs_status_idx" ON "email_jobs"("status");

-- AddForeignKey
ALTER TABLE "ai_usages" ADD CONSTRAINT "ai_usages_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passkeys" ADD CONSTRAINT "passkeys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buildings" ADD CONSTRAINT "buildings_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "condomini" ADD CONSTRAINT "condomini_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_rate_id_fkey" FOREIGN KEY ("rate_id") REFERENCES "rates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rates" ADD CONSTRAINT "rates_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rates" ADD CONSTRAINT "rates_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "balance_sheets" ADD CONSTRAINT "balance_sheets_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "balance_sheet_lines" ADD CONSTRAINT "balance_sheet_lines_balance_sheet_id_fkey" FOREIGN KEY ("balance_sheet_id") REFERENCES "balance_sheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_rate_id_fkey" FOREIGN KEY ("rate_id") REFERENCES "rates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "annual_reports" ADD CONSTRAINT "annual_reports_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "annual_report_expense_categories" ADD CONSTRAINT "annual_report_expense_categories_annual_report_id_fkey" FOREIGN KEY ("annual_report_id") REFERENCES "annual_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consent_records" ADD CONSTRAINT "consent_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_export_requests" ADD CONSTRAINT "data_export_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deletion_requests" ADD CONSTRAINT "deletion_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_access_logs" ADD CONSTRAINT "data_access_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenances" ADD CONSTRAINT "maintenances_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenances" ADD CONSTRAINT "maintenances_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assemblies" ADD CONSTRAINT "assemblies_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assembly_agenda_items" ADD CONSTRAINT "assembly_agenda_items_assembly_id_fkey" FOREIGN KEY ("assembly_id") REFERENCES "assemblies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assembly_participants" ADD CONSTRAINT "assembly_participants_assembly_id_fkey" FOREIGN KEY ("assembly_id") REFERENCES "assemblies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assembly_participants" ADD CONSTRAINT "assembly_participants_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assembly_resolutions" ADD CONSTRAINT "assembly_resolutions_assembly_id_fkey" FOREIGN KEY ("assembly_id") REFERENCES "assemblies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communications" ADD CONSTRAINT "communications_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_recipients" ADD CONSTRAINT "communication_recipients_communication_id_fkey" FOREIGN KEY ("communication_id") REFERENCES "communications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_recipients" ADD CONSTRAINT "communication_recipients_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delinquencies" ADD CONSTRAINT "delinquencies_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delinquencies" ADD CONSTRAINT "delinquencies_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "studios" ADD CONSTRAINT "studios_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "smtp_configs" ADD CONSTRAINT "smtp_configs_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_templates" ADD CONSTRAINT "email_templates_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
