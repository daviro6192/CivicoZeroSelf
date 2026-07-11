-- =============================================================================
-- Step 0: drop dependent view; it is recreated at the end against the new schema
-- =============================================================================

DROP VIEW IF EXISTS "agenda_items_view";

-- =============================================================================
-- Step A: replace UnitType enum (drop attico/monolocale/commerciale/garage,
--         add unita_indipendente/ufficio/negozio/magazzino/box_auto/cantina)
-- =============================================================================

CREATE TYPE "UnitType_new" AS ENUM (
  'appartamento',
  'unita_indipendente',
  'ufficio',
  'negozio',
  'magazzino',
  'box_auto',
  'cantina'
);

ALTER TABLE "units"
  ALTER COLUMN "type" TYPE "UnitType_new"
  USING (
    CASE "type"::text
      WHEN 'attico' THEN 'appartamento'
      WHEN 'monolocale' THEN 'appartamento'
      WHEN 'commerciale' THEN 'negozio'
      WHEN 'garage' THEN 'box_auto'
      ELSE "type"::text
    END
  )::"UnitType_new";

DROP TYPE "UnitType";
ALTER TYPE "UnitType_new" RENAME TO "UnitType";

-- =============================================================================
-- Step B: create Titolo enum
-- =============================================================================

CREATE TYPE "Titolo" AS ENUM (
  'proprietario',
  'comproprietario',
  'nudo_proprietario',
  'usufruttuario',
  'affittuario',
  'comodatario'
);

-- =============================================================================
-- Step C: create unit_condomini join table
-- =============================================================================

CREATE TABLE "unit_condomini" (
  "id"           UUID NOT NULL,
  "unit_id"      UUID NOT NULL,
  "condomino_id" UUID NOT NULL,
  "titolo"       "Titolo" NOT NULL,
  "created_at"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "unit_condomini_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "unit_condomini_unit_id_condomino_id_key" ON "unit_condomini"("unit_id", "condomino_id");
CREATE INDEX "unit_condomini_unit_id_idx" ON "unit_condomini"("unit_id");
CREATE INDEX "unit_condomini_condomino_id_idx" ON "unit_condomini"("condomino_id");

ALTER TABLE "unit_condomini"
  ADD CONSTRAINT "unit_condomini_unit_id_fkey"
    FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "unit_condomini"
  ADD CONSTRAINT "unit_condomini_condomino_id_fkey"
    FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =============================================================================
-- Step D: backfill unit_condomini from existing units.condomino_id +
--         condomini.titolo (free-text values mapped to enum)
-- =============================================================================

INSERT INTO "unit_condomini" ("id", "unit_id", "condomino_id", "titolo", "created_at")
SELECT
  gen_random_uuid(),
  u."id",
  u."condomino_id",
  CASE LOWER(COALESCE(NULLIF(TRIM(c."titolo"), ''), 'proprietario'))
    WHEN 'proprietario'      THEN 'proprietario'::"Titolo"
    WHEN 'comproprietario'   THEN 'comproprietario'::"Titolo"
    WHEN 'usufruttuario'     THEN 'usufruttuario'::"Titolo"
    WHEN 'nudo_proprietario' THEN 'nudo_proprietario'::"Titolo"
    WHEN 'nudo proprietario' THEN 'nudo_proprietario'::"Titolo"
    WHEN 'affittuario'       THEN 'affittuario'::"Titolo"
    WHEN 'inquilino'         THEN 'affittuario'::"Titolo"
    WHEN 'comodatario'       THEN 'comodatario'::"Titolo"
    ELSE 'proprietario'::"Titolo"
  END,
  NOW()
FROM "units" u
JOIN "condomini" c ON c."id" = u."condomino_id"
WHERE u."condomino_id" IS NOT NULL;

-- =============================================================================
-- Step E: rates.condomino_id -> rates.unit_id
--         Each existing rate is reassigned to the "primary" unit (lowest id)
--         of the condomino in that building. Rates whose condomino has no
--         units in the building become orphans and are deleted.
--         FK references from transactions/credit_notes are preserved because
--         rate ids stay the same.
-- =============================================================================

ALTER TABLE "rates" ADD COLUMN "unit_id" UUID;

UPDATE "rates" r
SET "unit_id" = pu."id"
FROM (
  SELECT DISTINCT ON (u."condomino_id", u."building_id")
    u."condomino_id",
    u."building_id",
    u."id"
  FROM "units" u
  WHERE u."condomino_id" IS NOT NULL
  ORDER BY u."condomino_id", u."building_id", u."id"
) pu
WHERE r."condomino_id" = pu."condomino_id"
  AND r."building_id" = pu."building_id";

DELETE FROM "rates" WHERE "unit_id" IS NULL;

ALTER TABLE "rates" DROP CONSTRAINT "rates_condomino_id_fkey";
DROP INDEX "rates_condomino_id_year_quarter_key";
ALTER TABLE "rates" DROP COLUMN "condomino_id";

ALTER TABLE "rates" ALTER COLUMN "unit_id" SET NOT NULL;

ALTER TABLE "rates"
  ADD CONSTRAINT "rates_unit_id_fkey"
    FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "rates_unit_id_idx" ON "rates"("unit_id");
CREATE UNIQUE INDEX "rates_unit_id_year_quarter_key" ON "rates"("unit_id", "year", "quarter");

-- =============================================================================
-- Step F: credit_notes.condomino_id -> credit_notes.unit_id (same pattern)
-- =============================================================================

ALTER TABLE "credit_notes" ADD COLUMN "unit_id" UUID;

UPDATE "credit_notes" cn
SET "unit_id" = pu."id"
FROM (
  SELECT DISTINCT ON (u."condomino_id", u."building_id")
    u."condomino_id",
    u."building_id",
    u."id"
  FROM "units" u
  WHERE u."condomino_id" IS NOT NULL
  ORDER BY u."condomino_id", u."building_id", u."id"
) pu
WHERE cn."condomino_id" = pu."condomino_id"
  AND cn."building_id" = pu."building_id";

DELETE FROM "credit_notes" WHERE "unit_id" IS NULL;

ALTER TABLE "credit_notes" DROP CONSTRAINT "credit_notes_condomino_id_fkey";
DROP INDEX "credit_notes_condomino_id_idx";
ALTER TABLE "credit_notes" DROP COLUMN "condomino_id";

ALTER TABLE "credit_notes" ALTER COLUMN "unit_id" SET NOT NULL;

ALTER TABLE "credit_notes"
  ADD CONSTRAINT "credit_notes_unit_id_fkey"
    FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "credit_notes_unit_id_idx" ON "credit_notes"("unit_id");

-- =============================================================================
-- Step G: drop legacy ownership columns now that data has been migrated
-- =============================================================================

ALTER TABLE "units" DROP CONSTRAINT "units_condomino_id_fkey";
DROP INDEX "units_condomino_id_idx";
ALTER TABLE "units" DROP COLUMN "condomino_id";

ALTER TABLE "condomini" DROP COLUMN "titolo";

-- =============================================================================
-- Step H: recreate agenda_items_view against new rate schema
--         Rates are now per-unit; the agenda row exposes the unit number in
--         the title and leaves condomino_id NULL (per-condomino filtering for
--         rates moves to the application layer).
-- =============================================================================

CREATE VIEW "agenda_items_view" AS
  -- Rates not fully paid
  SELECT
    'rate-' || r.id::text AS "id",
    'Rata Q' || r.quarter || ' ' || r.year || ' - Unita ' || u.number AS "title",
    'rate'::"AgendaItemType" AS "type",
    (CASE
      WHEN r.due_date < CURRENT_DATE THEN 'alta'
      WHEN r.due_date <= CURRENT_DATE + INTERVAL '14 days' THEN 'media'
      ELSE 'bassa'
    END)::"AgendaItemPriority" AS "priority",
    r.due_date AS "due_date",
    (CASE
      WHEN r.due_date < CURRENT_DATE THEN 'in_progress'
      ELSE 'pending'
    END)::"AgendaItemStatus" AS "status",
    'Finanze' AS "module",
    r.id AS "linked_id",
    r.building_id AS "building_id",
    b.name AS "building_name",
    b.studio_id AS "studio_id",
    NULL::uuid AS "condomino_id"
  FROM rates r
  JOIN buildings b ON b.id = r.building_id
  JOIN units u ON u.id = r.unit_id
  WHERE r.status <> 'paid'

  UNION ALL

  -- Tickets open or in progress
  SELECT
    'ticket-' || t.id::text,
    t.title,
    'ticket'::"AgendaItemType",
    t.priority::text::"AgendaItemPriority",
    t.created_at::date,
    (CASE t.status
      WHEN 'aperto' THEN 'pending'
      WHEN 'in_lavorazione' THEN 'in_progress'
    END)::"AgendaItemStatus",
    'Ticket',
    t.id,
    t.building_id,
    b.name,
    b.studio_id,
    t.condomino_id
  FROM tickets t
  JOIN buildings b ON b.id = t.building_id
  WHERE t.status IN ('aperto', 'in_lavorazione')

  UNION ALL

  -- Assemblies convocated
  SELECT
    'assembly-' || a.id::text,
    a.title,
    'assembly'::"AgendaItemType",
    (CASE
      WHEN a.date <= CURRENT_DATE + INTERVAL '7 days' THEN 'alta'
      WHEN a.date <= CURRENT_DATE + INTERVAL '14 days' THEN 'media'
      ELSE 'bassa'
    END)::"AgendaItemPriority",
    a.date,
    'scheduled'::"AgendaItemStatus",
    'Assemblee',
    a.id,
    a.building_id,
    b.name,
    b.studio_id,
    NULL::uuid
  FROM assemblies a
  JOIN buildings b ON b.id = a.building_id
  WHERE a.status = 'convocata'

  UNION ALL

  -- Maintenances scheduled or in progress with a planned date
  SELECT
    'maintenance-' || m.id::text,
    m.title,
    'maintenance'::"AgendaItemType",
    m.priority::text::"AgendaItemPriority",
    m.scheduled_date,
    (CASE m.status
      WHEN 'programmata' THEN 'scheduled'
      WHEN 'in_attesa' THEN 'pending'
      WHEN 'in_corso' THEN 'in_progress'
    END)::"AgendaItemStatus",
    'Manutenzioni',
    m.id,
    m.building_id,
    b.name,
    b.studio_id,
    NULL::uuid
  FROM maintenances m
  JOIN buildings b ON b.id = m.building_id
  WHERE m.status IN ('programmata', 'in_attesa', 'in_corso')
    AND m.scheduled_date IS NOT NULL;
