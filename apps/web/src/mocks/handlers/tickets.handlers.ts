import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { tickets } from '../data/tickets';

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

export const ticketsHandlers: HttpHandler[] = [
  // GET /tickets
  http.get(`${BASE}/tickets`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const status = url.searchParams.get('status');
    const buildingId = url.searchParams.get('buildingId');
    const priority = url.searchParams.get('priority');
    let filtered = [...tickets];
    if (search) {
      filtered = filtered.filter(
        (t) => t.title.toLowerCase().includes(search) || t.description.toLowerCase().includes(search),
      );
    }
    if (status) filtered = filtered.filter((t) => t.status === status);
    if (buildingId) filtered = filtered.filter((t) => t.buildingId === buildingId);
    if (priority) filtered = filtered.filter((t) => t.priority === priority);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /tickets/:id
  http.get(`${BASE}/tickets/:id`, async ({ params }) => {
    await delay(200);
    const ticket = tickets.find((t) => t.id === params.id);
    if (!ticket) return HttpResponse.json({ message: 'Ticket not found' }, { status: 404 });
    return HttpResponse.json(ticket);
  }),

  // PATCH /tickets/:id
  http.patch(`${BASE}/tickets/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = tickets.findIndex((t) => t.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Ticket not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    const existing = tickets[idx];
    if (existing) {
      tickets[idx] = { ...existing, ...body, updatedAt: new Date().toISOString() } as typeof existing;
    }
    return HttpResponse.json(tickets[idx]);
  }),

  // POST /tickets/:id/assign
  http.post(`${BASE}/tickets/:id/assign`, async ({ params, request }) => {
    await delay(200);
    const idx = tickets.findIndex((t) => t.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Ticket not found' }, { status: 404 });
    await request.json();
    tickets[idx] = {
      ...tickets[idx],
      status: 'in_lavorazione',
      updatedAt: new Date().toISOString(),
    } as any;
    return HttpResponse.json(tickets[idx]);
  }),

  // POST /tickets/:id/messages
  http.post(`${BASE}/tickets/:id/messages`, async ({ params, request }) => {
    await delay(200);
    const ticket = tickets.find((t) => t.id === params.id);
    if (!ticket) return HttpResponse.json({ message: 'Ticket not found' }, { status: 404 });
    const body = (await request.json()) as { body: string };
    const newMsg = {
      id: `msg${Date.now()}`,
      ticketId: params.id as string,
      senderId: '1',
      senderName: 'Marco Bianchi',
      body: body.body,
      createdAt: new Date().toISOString(),
    };
    (ticket.messages ?? []).push(newMsg);
    return HttpResponse.json(newMsg, { status: 201 });
  }),

  // GET /condomini/:id/tickets
  http.get(`${BASE}/condomini/:id/tickets`, async ({ params, request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = tickets.filter((t) => t.condominoId === params.id);
    return HttpResponse.json(paginate(filtered, url));
  }),
];
