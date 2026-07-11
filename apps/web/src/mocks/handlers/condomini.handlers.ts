import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { condomini } from '../data/users';
import { units, buildings } from '../data/buildings';
import { rates } from '../data/finance';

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

function enrichCondomino(c: (typeof condomini)[0]) {
  const unit = units.find((u) => u.id === c.unitId);
  const building = buildings.find((b) => b.id === c.buildingId);
  const ownedUnitIds = units.filter((u) => u.condomini.some((uc) => uc.condominoId === c.id)).map((u) => u.id);
  const condoRates = rates.filter((r) => ownedUnitIds.includes(r.unitId));
  const totalUnpaid = condoRates.filter((r) => r.status !== 'paid').reduce((s, r) => s + r.amount - r.paidAmount, 0);
  return {
    id: c.id,
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    phone: c.phone,
    buildingId: c.buildingId,
    buildingName: building?.name || '',
    unitId: c.unitId,
    unitNumber: unit?.number || '',
    millesimi: c.millesimi,
    isActive: true,
    isDelinquent: totalUnpaid > 0,
    totalUnpaid,
    createdAt: '2025-01-01T00:00:00Z',
  };
}

export const condominiHandlers: HttpHandler[] = [
  // GET /condomini
  http.get(`${BASE}/condomini`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const buildingId = url.searchParams.get('buildingId');
    const delinquent = url.searchParams.get('delinquent');
    let filtered = condomini.map(enrichCondomino);
    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.firstName.toLowerCase().includes(search) ||
          c.lastName.toLowerCase().includes(search) ||
          c.email.toLowerCase().includes(search),
      );
    }
    if (buildingId) filtered = filtered.filter((c) => c.buildingId === buildingId);
    if (delinquent === 'true') filtered = filtered.filter((c) => c.isDelinquent);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // POST /condomini
  http.post(`${BASE}/condomini`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newCondomino = {
      id: `${Date.now()}`,
      firstName: body.firstName as string,
      lastName: body.lastName as string,
      email: body.email as string,
      phone: (body.phone as string) || '',
      buildingId: body.buildingId as string,
      unitId: body.unitId as string,
      millesimi: 0,
    };
    condomini.push(newCondomino);
    return HttpResponse.json(enrichCondomino(newCondomino), { status: 201 });
  }),

  // GET /condomini/:id
  http.get(`${BASE}/condomini/:id`, async ({ params }) => {
    await delay(200);
    const condo = condomini.find((c) => c.id === params.id);
    if (!condo) return HttpResponse.json({ message: 'Condomino not found' }, { status: 404 });
    return HttpResponse.json(enrichCondomino(condo));
  }),

  // PATCH /condomini/:id
  http.patch(`${BASE}/condomini/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = condomini.findIndex((c) => c.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Condomino not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    condomini[idx] = { ...condomini[idx], ...body } as any;
    return HttpResponse.json(enrichCondomino(condomini[idx]!));
  }),

  // DELETE /condomini/:id
  http.delete(`${BASE}/condomini/:id`, async ({ params }) => {
    await delay(200);
    const idx = condomini.findIndex((c) => c.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Condomino not found' }, { status: 404 });
    condomini.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // POST /condomini/:id/invite
  http.post(`${BASE}/condomini/:id/invite`, async ({ params }) => {
    await delay(200);
    const condo = condomini.find((c) => c.id === params.id);
    if (!condo) return HttpResponse.json({ message: 'Condomino not found' }, { status: 404 });
    return HttpResponse.json({ success: true, email: condo.email });
  }),

  // GET /condomini/:id/rates
  http.get(`${BASE}/condomini/:id/rates`, async ({ params, request }) => {
    await delay(200);
    const url = new URL(request.url);
    const ownedUnitIds = units.filter((u) => u.condomini.some((uc) => uc.condominoId === params.id)).map((u) => u.id);
    const condoRates = rates.filter((r) => ownedUnitIds.includes(r.unitId));
    return HttpResponse.json(paginate(condoRates, url));
  }),
];
