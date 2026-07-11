import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { buildings, units } from '../data/buildings';
import { rates } from '../data/finance';
import { assemblies } from '../data/assemblies';
import { tickets } from '../data/tickets';
import { documents } from '../data/documents';
import { suppliers } from '../data/suppliers';
import { maintenances } from '../data/maintenance';
import { communications } from '../data/communications';
import { connectNotifications } from '../data/connect-notifications';
import { condomini } from '../data/users';

const BASE = '/api/v1';

function paginate<T>(items: T[], url: URL) {
  const page = Number(url.searchParams.get('page') || '1');
  const limit = Number(url.searchParams.get('limit') || '10');
  const total = items.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const data = items.slice(start, start + limit);
  return {
    data,
    meta: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
  };
}

// Mock condomino context: Giuseppe Rossi, condominoId '20', buildingId 'b1'
const CONDO_ID = '20';
const CONDO_BUILDINGS = ['b1', 'b2', 'b4'];

export const connectHandlers: HttpHandler[] = [
  // GET /connect/home
  http.get(`${BASE}/connect/home`, async () => {
    await delay(200);
    const myBuildings = buildings.filter((b) => CONDO_BUILDINGS.includes(b.id));
    const myUnitIds = units.filter((u) => u.condomini.some((uc) => uc.condominoId === CONDO_ID)).map((u) => u.id);
    const myRates = rates.filter((r) => myUnitIds.includes(r.unitId));
    const myTickets = tickets.filter((t) => t.condominoId === CONDO_ID);
    const unread = connectNotifications.filter((n) => !n.read).length;
    return HttpResponse.json({
      condomino: { id: CONDO_ID, name: 'Giuseppe Rossi' },
      buildings: myBuildings.map((b) => ({ id: b.id, name: b.name, address: b.address })),
      unpaidRates: myRates.filter((r) => r.status !== 'paid').length,
      totalUnpaid: myRates.filter((r) => r.status !== 'paid').reduce((s, r) => s + r.amount - r.paidAmount, 0),
      openTickets: myTickets.filter((t) => t.status !== 'risolto').length,
      unreadNotifications: unread,
      nextAssembly: assemblies.find((a) => a.status === 'convocata'),
    });
  }),

  // GET /connect/properties
  http.get(`${BASE}/connect/properties`, async () => {
    await delay(200);
    const myUnits = units.filter((u) => condomini.filter((c) => c.id.startsWith('20')).some((c) => c.unitId === u.id));
    const result = myUnits.map((u) => {
      const building = buildings.find((b) => b.id === u.buildingId);
      return {
        unitId: u.id,
        buildingId: u.buildingId,
        buildingName: building?.name || '',
        buildingAddress: building?.address || '',
        unitNumber: u.number,
        floor: u.floor,
        type: u.type,
        sqm: u.sqm,
        millesimi: u.millesimi,
      };
    });
    return HttpResponse.json(result);
  }),

  // GET /connect/properties/:id
  http.get(`${BASE}/connect/properties/:id`, async ({ params }) => {
    await delay(200);
    const unit = units.find((u) => u.id === params.id);
    if (!unit) return HttpResponse.json({ message: 'Property not found' }, { status: 404 });
    const building = buildings.find((b) => b.id === unit.buildingId);
    return HttpResponse.json({
      ...unit,
      buildingName: building?.name || '',
      buildingAddress: building?.address || '',
    });
  }),

  // GET /connect/rates
  http.get(`${BASE}/connect/rates`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const myUnitIds = units.filter((u) => u.condomini.some((uc) => uc.condominoId === CONDO_ID)).map((u) => u.id);
    const filtered = rates.filter((r) => myUnitIds.includes(r.unitId));
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /connect/balance-sheets
  http.get(`${BASE}/connect/balance-sheets`, async () => {
    await delay(200);
    return HttpResponse.json([
      {
        id: 'bs1',
        buildingId: 'b1',
        buildingName: 'Condominio Via Roma 15',
        year: 2025,
        type: 'consuntivo',
        total: 26000,
        createdAt: '2026-01-15T10:00:00Z',
      },
      {
        id: 'bs2',
        buildingId: 'b1',
        buildingName: 'Condominio Via Roma 15',
        year: 2026,
        type: 'preventivo',
        total: 28000,
        createdAt: '2026-02-01T09:00:00Z',
      },
    ]);
  }),

  // GET /connect/preventivi
  http.get(`${BASE}/connect/preventivi`, async () => {
    await delay(200);
    return HttpResponse.json([
      {
        id: 'bs2',
        buildingId: 'b1',
        buildingName: 'Condominio Via Roma 15',
        year: 2026,
        type: 'preventivo',
        total: 28000,
        createdAt: '2026-02-01T09:00:00Z',
      },
    ]);
  }),

  // GET /connect/assemblies
  http.get(`${BASE}/connect/assemblies`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = assemblies.filter((a) => CONDO_BUILDINGS.includes(a.buildingId));
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /connect/assemblies/:id
  http.get(`${BASE}/connect/assemblies/:id`, async ({ params }) => {
    await delay(200);
    const assembly = assemblies.find((a) => a.id === params.id);
    if (!assembly) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    return HttpResponse.json(assembly);
  }),

  // POST /connect/assemblies/:id/rsvp
  http.post(`${BASE}/connect/assemblies/:id/rsvp`, async ({ params, request }) => {
    await delay(200);
    const assembly = assemblies.find((a) => a.id === params.id);
    if (!assembly) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    const body = (await request.json()) as { rsvpStatus: string; delegation?: string };
    return HttpResponse.json({ success: true, rsvpStatus: body.rsvpStatus });
  }),

  // GET /connect/tickets
  http.get(`${BASE}/connect/tickets`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = tickets.filter((t) => t.condominoId === CONDO_ID);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // POST /connect/tickets
  http.post(`${BASE}/connect/tickets`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newTicket = {
      id: `tk${Date.now()}`,
      ...body,
      condominoId: CONDO_ID,
      condominoName: 'Giuseppe Rossi',
      status: 'aperto',
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    tickets.push(newTicket as any);
    return HttpResponse.json(newTicket, { status: 201 });
  }),

  // GET /connect/tickets/:id
  http.get(`${BASE}/connect/tickets/:id`, async ({ params }) => {
    await delay(200);
    const ticket = tickets.find((t) => t.id === params.id);
    if (!ticket) return HttpResponse.json({ message: 'Ticket not found' }, { status: 404 });
    return HttpResponse.json(ticket);
  }),

  // POST /connect/tickets/:id/messages
  http.post(`${BASE}/connect/tickets/:id/messages`, async ({ params, request }) => {
    await delay(200);
    const ticket = tickets.find((t) => t.id === params.id);
    if (!ticket) return HttpResponse.json({ message: 'Ticket not found' }, { status: 404 });
    const body = (await request.json()) as { body: string };
    const newMsg = {
      id: `msg${Date.now()}`,
      ticketId: params.id as string,
      senderId: CONDO_ID,
      senderName: 'Giuseppe Rossi',
      body: body.body,
      createdAt: new Date().toISOString(),
    };
    (ticket.messages ?? []).push(newMsg);
    return HttpResponse.json(newMsg, { status: 201 });
  }),

  // GET /connect/documents
  http.get(`${BASE}/connect/documents`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = documents.filter((d) => !!d.buildingId && CONDO_BUILDINGS.includes(d.buildingId));
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /connect/suppliers
  http.get(`${BASE}/connect/suppliers`, async () => {
    await delay(200);
    const publicSuppliers = suppliers.map(({ id, company, contact, email, phone, category }) => ({
      id,
      company,
      contact,
      email,
      phone,
      category,
    }));
    return HttpResponse.json(publicSuppliers);
  }),

  // GET /connect/maintenances
  http.get(`${BASE}/connect/maintenances`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = maintenances.filter((m) => CONDO_BUILDINGS.includes(m.buildingId));
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /connect/communications
  http.get(`${BASE}/connect/communications`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = communications.filter((c) => (c.recipients ?? []).some((r) => r.condominoId === CONDO_ID));
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /connect/notifications
  http.get(`${BASE}/connect/notifications`, async () => {
    await delay(200);
    return HttpResponse.json(connectNotifications);
  }),

  // PATCH /connect/notifications/:id/read
  http.patch(`${BASE}/connect/notifications/:id/read`, async ({ params }) => {
    await delay(200);
    const idx = connectNotifications.findIndex((n) => n.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Notification not found' }, { status: 404 });
    (connectNotifications[idx] as any) = { ...connectNotifications[idx], read: true };
    return HttpResponse.json(connectNotifications[idx]);
  }),

  // POST /connect/notifications/read-all
  http.post(`${BASE}/connect/notifications/read-all`, async () => {
    await delay(200);
    connectNotifications.forEach((n, i) => {
      (connectNotifications[i] as any) = { ...n, read: true };
    });
    return HttpResponse.json({ success: true });
  }),

  // GET /connect/notifications/unread-count
  http.get(`${BASE}/connect/notifications/unread-count`, async () => {
    await delay(200);
    const count = connectNotifications.filter((n) => !n.read).length;
    return HttpResponse.json({ count });
  }),
];
