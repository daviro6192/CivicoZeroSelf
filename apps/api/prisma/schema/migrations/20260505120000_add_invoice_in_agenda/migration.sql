-- AlterEnum
ALTER TYPE "AgendaItemType" ADD VALUE 'invoice';

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN "payment_due_date" DATE;
ALTER TABLE "transactions" ADD COLUMN "paid_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "transactions_payment_due_date_paid_at_idx" ON "transactions"("payment_due_date", "paid_at");

-- View rebuild: extend agenda_items_view with supplier invoices to be paid.
DROP VIEW "agenda_items_view";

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
    AND m.scheduled_date IS NOT NULL

  UNION ALL

  -- Supplier invoices to be paid (uscita transactions with payment_due_date set and not yet paid)
  SELECT
    'invoice-' || tx.id::text,
    'Pagare ' || tx.description || COALESCE(' a ' || s.company, '') AS "title",
    'invoice'::"AgendaItemType",
    (CASE
      WHEN tx.payment_due_date < CURRENT_DATE THEN 'alta'
      WHEN tx.payment_due_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'alta'
      WHEN tx.payment_due_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'media'
      ELSE 'bassa'
    END)::"AgendaItemPriority",
    tx.payment_due_date,
    (CASE
      WHEN tx.payment_due_date < CURRENT_DATE THEN 'in_progress'
      ELSE 'pending'
    END)::"AgendaItemStatus",
    'Finanze',
    tx.id,
    tx.building_id,
    b.name,
    b.studio_id,
    NULL::uuid
  FROM transactions tx
  LEFT JOIN suppliers s ON s.id = tx.supplier_id
  JOIN buildings b ON b.id = tx.building_id
  WHERE tx.type = 'uscita'
    AND tx.payment_due_date IS NOT NULL
    AND tx.paid_at IS NULL
    AND tx.is_active = true;
