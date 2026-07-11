import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { documents } from '../data/documents';

const BASE = '/api/v1';

function paginate<T>(items: T[], url: URL): { data: T[]; meta: Record<string, number | boolean> } {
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

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}

function buildMockDocument(formData: FormData): Record<string, unknown> {
  const file = formData.get('file') as File | null;
  const name = getString(formData, 'name') || file?.name || 'documento';
  const category = getString(formData, 'category') || 'altro';
  const buildingId = getString(formData, 'buildingId');
  const notes = getString(formData, 'notes');
  return {
    id: `doc${String(Date.now())}`,
    name,
    category,
    type: file?.type || 'application/pdf',
    size: file?.size ?? 0,
    buildingId,
    buildingName: '',
    uploadedBy: '1',
    uploadedByName: 'Marco Bianchi',
    notes: notes || undefined,
    tags: [],
    createdAt: new Date().toISOString(),
  };
}

export const documentsHandlers: HttpHandler[] = [
  http.get(`${BASE}/documents`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const buildingId = url.searchParams.get('buildingId');
    const category = url.searchParams.get('category');
    let filtered = [...documents];
    if (search) {
      filtered = filtered.filter(
        (d) => d.name.toLowerCase().includes(search) || (d.notes && d.notes.toLowerCase().includes(search)),
      );
    }
    if (buildingId) filtered = filtered.filter((d) => d.buildingId === buildingId);
    if (category) filtered = filtered.filter((d) => d.category === category);
    return HttpResponse.json(paginate(filtered, url));
  }),

  http.post(`${BASE}/documents`, async ({ request }) => {
    await delay(200);
    const formData = await request.formData();
    const newDoc = buildMockDocument(formData);
    documents.push(newDoc as any);
    return HttpResponse.json(newDoc, { status: 201 });
  }),

  http.get(`${BASE}/documents/registro/:buildingId`, async () => {
    await delay(200);
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    return new HttpResponse(pdf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="registro.pdf"',
      },
    });
  }),

  http.get(`${BASE}/documents/:id`, async ({ params }) => {
    await delay(200);
    const doc = documents.find((d) => d.id === params.id);
    if (!doc) return HttpResponse.json({ message: 'Document not found' }, { status: 404 });
    return HttpResponse.json(doc);
  }),

  http.patch(`${BASE}/documents/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = documents.findIndex((d) => d.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Document not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    documents[idx] = { ...documents[idx], ...body } as any;
    return HttpResponse.json(documents[idx]);
  }),

  http.delete(`${BASE}/documents/:id`, async ({ params }) => {
    await delay(200);
    const idx = documents.findIndex((d) => d.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Document not found' }, { status: 404 });
    documents.splice(idx, 1);
    return HttpResponse.json({ message: 'Document deleted' });
  }),

  http.get(`${BASE}/documents/:id/download`, async ({ params }) => {
    await delay(200);
    const doc = documents.find((d) => d.id === params.id);
    if (!doc) return HttpResponse.json({ message: 'Document not found' }, { status: 404 });
    const placeholder = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    return new HttpResponse(placeholder, {
      status: 200,
      headers: {
        'Content-Type': doc.type,
        'Content-Disposition': `attachment; filename="${doc.name}"`,
      },
    });
  }),
];
