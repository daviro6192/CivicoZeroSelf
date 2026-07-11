-- AlterTable
ALTER TABLE "unit_condomini" ADD COLUMN "is_main" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: for each unit, the earliest assignment of each group becomes main
-- (owners: proprietario/comproprietario, tenants: affittuario/comodatario)
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY unit_id,
             CASE WHEN titolo::text IN ('proprietario', 'comproprietario') THEN 'owner' ELSE 'tenant' END
           ORDER BY created_at, id
         ) AS rn
  FROM "unit_condomini"
  WHERE titolo::text IN ('proprietario', 'comproprietario', 'affittuario', 'comodatario')
)
UPDATE "unit_condomini" uc
SET "is_main" = true
FROM ranked
WHERE uc.id = ranked.id AND ranked.rn = 1;
