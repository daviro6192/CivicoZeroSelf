import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { maintenances } from '../data/maintenance';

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

export const maintenanceHandlers: HttpHandler[] = [
  // GET /maintenances
  http.get(`${BASE}/maintenances`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const buildingId = url.searchParams.get('buildingId');
    const status = url.searchParams.get('status');
    const priority = url.searchParams.get('priority');
    const category = url.searchParams.get('category');
    const supplierId = url.searchParams.get('supplierId');
    let filtered = [...maintenances];
    if (search) {
      filtered = filtered.filter(
        (m) =>
          m.title.toLowerCase().includes(search) || (m.description && m.description.toLowerCase().includes(search)),
      );
    }
    if (buildingId) filtered = filtered.filter((m) => m.buildingId === buildingId);
    if (status) filtered = filtered.filter((m) => m.status === status);
    if (priority) filtered = filtered.filter((m) => m.priority === priority);
    if (category) filtered = filtered.filter((m) => m.category === category);
    if (supplierId) filtered = filtered.filter((m) => m.supplierId === supplierId);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // POST /maintenances
  http.post(`${BASE}/maintenances`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newMaint = {
      id: `m${Date.now()}`,
      ...body,
      status: 'in_attesa',
      createdAt: new Date().toISOString(),
    };
    maintenances.push(newMaint as any);
    return HttpResponse.json(newMaint, { status: 201 });
  }),

  // GET /maintenances/:id
  http.get(`${BASE}/maintenances/:id`, async ({ params }) => {
    await delay(200);
    const m = maintenances.find((m) => m.id === params.id);
    if (!m) return HttpResponse.json({ message: 'Maintenance not found' }, { status: 404 });
    return HttpResponse.json(m);
  }),

  // PATCH /maintenances/:id
  http.patch(`${BASE}/maintenances/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = maintenances.findIndex((m) => m.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Maintenance not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    maintenances[idx] = { ...maintenances[idx], ...body } as any;
    return HttpResponse.json(maintenances[idx]);
  }),

  // DELETE /maintenances/:id
  http.delete(`${BASE}/maintenances/:id`, async ({ params }) => {
    await delay(200);
    const idx = maintenances.findIndex((m) => m.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Maintenance not found' }, { status: 404 });
    maintenances.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
