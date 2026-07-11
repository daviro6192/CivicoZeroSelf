-- Distinguish maintenance interventions from recurring supply contracts
-- (utenze come luce, gas, acqua) that share the same lifecycle but need their
-- own listing in the studio UI.

CREATE TYPE "MaintenanceKind" AS ENUM ('intervento', 'fornitura');

ALTER TABLE "maintenances"
  ADD COLUMN "kind" "MaintenanceKind" NOT NULL DEFAULT 'intervento';

CREATE INDEX "maintenances_kind_idx" ON "maintenances"("kind");

-- Extra categories used mostly by supply records.
ALTER TYPE "MaintenanceCategory" ADD VALUE IF NOT EXISTS 'elettricita';
ALTER TYPE "MaintenanceCategory" ADD VALUE IF NOT EXISTS 'gas';
ALTER TYPE "MaintenanceCategory" ADD VALUE IF NOT EXISTS 'acqua';
ALTER TYPE "MaintenanceCategory" ADD VALUE IF NOT EXISTS 'internet';
ALTER TYPE "MaintenanceCategory" ADD VALUE IF NOT EXISTS 'telefono';
