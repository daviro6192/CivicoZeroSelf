import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { delinquencies, delinquencySummaries, delinquencyGlobalSummary } from '../data/delinquency';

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

export const delinquencyHandlers: HttpHandler[] = [
  // GET /delinquencies
  http.get(`${BASE}/delinquencies`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const buildingId = url.searchParams.get('buildingId');
    const status = url.searchParams.get('status');
    let filtered = [...delinquencies];
    if (search) {
      filtered = filtered.filter(
        (d) => d.condominoName.toLowerCase().includes(search) || d.buildingName.toLowerCase().includes(search),
      );
    }
    if (buildingId) filtered = filtered.filter((d) => d.buildingId === buildingId);
    if (status) filtered = filtered.filter((d) => d.status === status);
    return HttpResponse.json({
      ...paginate(filtered, url),
      summaries: delinquencySummaries,
      globalSummary: delinquencyGlobalSummary,
    });
  }),

  // GET /delinquencies/:id
  http.get(`${BASE}/delinquencies/:id`, async ({ params }) => {
    await delay(200);
    const d = delinquencies.find((del) => del.id === params.id);
    if (!d) return HttpResponse.json({ message: 'Delinquency not found' }, { status: 404 });
    return HttpResponse.json(d);
  }),

  // PATCH /delinquencies/:id
  http.patch(`${BASE}/delinquencies/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = delinquencies.findIndex((d) => d.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Delinquency not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    delinquencies[idx] = { ...delinquencies[idx], ...body } as any;
    return HttpResponse.json(delinquencies[idx]);
  }),

  // POST /delinquencies/:id/notify
  http.post(`${BASE}/delinquencies/:id/notify`, async ({ params }) => {
    await delay(200);
    const idx = delinquencies.findIndex((d) => d.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Delinquency not found' }, { status: 404 });
    const current = delinquencies[idx]!;
    const updated = {
      ...current,
      notificationsSent: current.notificationsSent + 1,
      lastNotificationDate: new Date().toISOString().split('T')[0],
    };
    delinquencies[idx] = updated as any;
    return HttpResponse.json({ success: true, notificationsSent: updated.notificationsSent });
  }),
];
