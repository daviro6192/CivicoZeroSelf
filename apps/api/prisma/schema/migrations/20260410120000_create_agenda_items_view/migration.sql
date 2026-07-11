-- CreateView
CREATE VIEW "agenda_items_view" AS
  -- Rates not fully paid
  SELECT
    'rate-' || r.id::text AS "id",
    'Rata Q' || r.quarter || ' ' || r.year || ' - ' || u.first_name || ' ' || u.last_name AS "title",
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
    r.condomino_id AS "condomino_id"
  FROM rates r
  JOIN buildings b ON b.id = r.building_id
  JOIN condomini c ON c.id = r.condomino_id
  JOIN users u ON u.id = c.user_id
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
