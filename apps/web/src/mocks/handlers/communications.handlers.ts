import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { communications } from '../data/communications';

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

export const communicationsHandlers: HttpHandler[] = [
  // GET /communications
  http.get(`${BASE}/communications`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const buildingId = url.searchParams.get('buildingId');
    const status = url.searchParams.get('status');
    let filtered = [...communications];
    if (search) {
      filtered = filtered.filter(
        (c) => c.subject.toLowerCase().includes(search) || c.body.toLowerCase().includes(search),
      );
    }
    if (buildingId) filtered = filtered.filter((c) => c.buildingId === buildingId);
    if (status) filtered = filtered.filter((c) => c.status === status);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // POST /communications
  http.post(`${BASE}/communications`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newComm = {
      id: `com${Date.now()}`,
      ...body,
      status: 'draft',
      recipientCount: 0,
      recipients: [],
      attachmentIds: [],
      createdAt: new Date().toISOString(),
    };
    communications.push(newComm as any);
    return HttpResponse.json(newComm, { status: 201 });
  }),

  // GET /communications/:id
  http.get(`${BASE}/communications/:id`, async ({ params }) => {
    await delay(200);
    const comm = communications.find((c) => c.id === params.id);
    if (!comm) return HttpResponse.json({ message: 'Communication not found' }, { status: 404 });
    return HttpResponse.json(comm);
  }),

  // PATCH /communications/:id
  http.patch(`${BASE}/communications/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = communications.findIndex((c) => c.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Communication not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    communications[idx] = { ...communications[idx], ...body } as any;
    return HttpResponse.json(communications[idx]);
  }),

  // DELETE /communications/:id
  http.delete(`${BASE}/communications/:id`, async ({ params }) => {
    await delay(200);
    const idx = communications.findIndex((c) => c.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Communication not found' }, { status: 404 });
    communications.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // POST /communications/:id/resend
  http.post(`${BASE}/communications/:id/resend`, async ({ params }) => {
    await delay(200);
    const comm = communications.find((c) => c.id === params.id);
    if (!comm) return HttpResponse.json({ message: 'Communication not found' }, { status: 404 });
    return HttpResponse.json({ success: true, sentDate: new Date().toISOString() });
  }),
];
