import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { suppliers } from '../data/suppliers';
import { buildings } from '../data/buildings';
import { maintenances } from '../data/maintenance';
import { transactions } from '../data/finance';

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

export const suppliersHandlers: HttpHandler[] = [
  // GET /suppliers
  http.get(`${BASE}/suppliers`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const category = url.searchParams.get('category');
    let filtered = [...suppliers];
    if (search) {
      filtered = filtered.filter(
        (s) =>
          s.company.toLowerCase().includes(search) ||
          s.contact.toLowerCase().includes(search) ||
          s.email.toLowerCase().includes(search),
      );
    }
    if (category) filtered = filtered.filter((s) => s.category === category);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /suppliers/condomino
  http.get(`${BASE}/suppliers/condomino`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    let filtered = suppliers.map(({ id, company, contact, email, phone, piva, category }) => ({
      id,
      company,
      contact,
      email,
      phone,
      piva,
      category,
    }));
    if (search) {
      filtered = filtered.filter(
        (s) => s.company.toLowerCase().includes(search) || s.contact.toLowerCase().includes(search),
      );
    }
    return HttpResponse.json(paginate(filtered, url));
  }),

  // POST /suppliers
  http.post(`${BASE}/suppliers`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newSupplier = {
      id: `s${Date.now()}`,
      ...body,
      rating: 0,
      jobsCompleted: 0,
      studioId: 's1',
      createdAt: new Date().toISOString(),
    };
    suppliers.push(newSupplier as any);
    return HttpResponse.json(newSupplier, { status: 201 });
  }),

  // GET /suppliers/:id/condomino
  http.get(`${BASE}/suppliers/:id/condomino`, async ({ params }) => {
    await delay(200);
    const s = suppliers.find((s) => s.id === params.id);
    if (!s) return HttpResponse.json({ message: 'Supplier not found' }, { status: 404 });
    const { id, company, contact, email, phone, piva, category } = s;
    return HttpResponse.json({ id, company, contact, email, phone, piva, category });
  }),

  // GET /suppliers/:id
  http.get(`${BASE}/suppliers/:id`, async ({ params }) => {
    await delay(200);
    const supplier = suppliers.find((s) => s.id === params.id);
    if (!supplier) return HttpResponse.json({ message: 'Supplier not found' }, { status: 404 });
    return HttpResponse.json(supplier);
  }),

  // PATCH /suppliers/:id
  http.patch(`${BASE}/suppliers/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = suppliers.findIndex((s) => s.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Supplier not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    suppliers[idx] = { ...suppliers[idx], ...body } as any;
    return HttpResponse.json(suppliers[idx]);
  }),

  // POST /suppliers/:id/buildings/:buildingId
  http.post(`${BASE}/suppliers/:id/buildings/:buildingId`, async ({ params }) => {
    await delay(200);
    const supplier = suppliers.find((s) => s.id === params.id);
    if (!supplier) return HttpResponse.json({ message: 'Supplier not found' }, { status: 404 });
    const building = buildings.find((b) => b.id === params.buildingId);
    if (!building) return HttpResponse.json({ message: 'Building not found' }, { status: 404 });
    const current = supplier.buildings ?? [];
    if (!current.some((b) => b.id === building.id)) {
      supplier.buildings = [...current, { id: building.id, name: building.name }];
    }
    return HttpResponse.json(supplier);
  }),

  // DELETE /suppliers/:id/buildings/:buildingId
  http.delete(`${BASE}/suppliers/:id/buildings/:buildingId`, async ({ params }) => {
    await delay(200);
    const supplier = suppliers.find((s) => s.id === params.id);
    if (!supplier) return HttpResponse.json({ message: 'Supplier not found' }, { status: 404 });
    supplier.buildings = (supplier.buildings ?? []).filter((b) => b.id !== params.buildingId);
    return HttpResponse.json(supplier);
  }),

  // DELETE /suppliers/:id
  http.delete(`${BASE}/suppliers/:id`, async ({ params }) => {
    await delay(200);
    const idx = suppliers.findIndex((s) => s.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Supplier not found' }, { status: 404 });
    suppliers.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // GET /suppliers/:id/maintenances
  http.get(`${BASE}/suppliers/:id/maintenances`, async ({ params, request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = maintenances.filter((m) => m.supplierId === params.id);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /suppliers/:id/payments
  http.get(`${BASE}/suppliers/:id/payments`, async ({ params, request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = transactions.filter((t) => t.supplierId === params.id && t.type === 'uscita');
    return HttpResponse.json(paginate(filtered, url));
  }),
];
