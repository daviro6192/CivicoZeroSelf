import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { assemblies } from '../data/assemblies';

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

export const assembliesHandlers: HttpHandler[] = [
  // GET /assemblies
  http.get(`${BASE}/assemblies`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const buildingId = url.searchParams.get('buildingId');
    const status = url.searchParams.get('status');
    let filtered = [...assemblies];
    if (search) filtered = filtered.filter((a) => a.title.toLowerCase().includes(search));
    if (buildingId) filtered = filtered.filter((a) => a.buildingId === buildingId);
    if (status) filtered = filtered.filter((a) => a.status === status);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // POST /assemblies
  http.post(`${BASE}/assemblies`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newAssembly = {
      id: `a${Date.now()}`,
      ...body,
      status: 'bozza',
      totalMillesimi: 1000,
      presentMillesimi: 0,
      quorumRequired: 500,
      quorumReached: false,
      participants: [],
      resolutions: [],
      createdAt: new Date().toISOString(),
    };
    assemblies.push(newAssembly as any);
    return HttpResponse.json(newAssembly, { status: 201 });
  }),

  // GET /assemblies/:id
  http.get(`${BASE}/assemblies/:id`, async ({ params }) => {
    await delay(200);
    const assembly = assemblies.find((a) => a.id === params.id);
    if (!assembly) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    return HttpResponse.json(assembly);
  }),

  // PATCH /assemblies/:id
  http.patch(`${BASE}/assemblies/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = assemblies.findIndex((a) => a.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    assemblies[idx] = { ...assemblies[idx], ...body } as any;
    return HttpResponse.json(assemblies[idx]);
  }),

  // DELETE /assemblies/:id
  http.delete(`${BASE}/assemblies/:id`, async ({ params }) => {
    await delay(200);
    const idx = assemblies.findIndex((a) => a.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    assemblies.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // POST /assemblies/:id/convene
  http.post(`${BASE}/assemblies/:id/convene`, async ({ params }) => {
    await delay(200);
    const idx = assemblies.findIndex((a) => a.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    assemblies[idx] = {
      ...assemblies[idx],
      status: 'convocata',
      convocationDate: new Date().toISOString().split('T')[0],
    } as any;
    return HttpResponse.json(assemblies[idx]);
  }),

  // POST /assemblies/:id/invite
  http.post(`${BASE}/assemblies/:id/invite`, async ({ params }) => {
    await delay(200);
    const assembly = assemblies.find((a) => a.id === params.id);
    if (!assembly) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    return HttpResponse.json({ success: true, invitedCount: (assembly.participants ?? []).length || 4 });
  }),

  // PATCH /assemblies/:id/participants/:pid
  http.patch(`${BASE}/assemblies/:id/participants/:pid`, async ({ params, request }) => {
    await delay(200);
    const assembly = assemblies.find((a) => a.id === params.id);
    if (!assembly) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    const participants = assembly.participants ?? [];
    const pIdx = participants.findIndex((p) => p.id === params.pid);
    if (pIdx === -1) return HttpResponse.json({ message: 'Participant not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    participants[pIdx] = { ...participants[pIdx], ...body } as any;
    return HttpResponse.json(participants[pIdx]);
  }),

  // POST /assemblies/:id/start
  http.post(`${BASE}/assemblies/:id/start`, async ({ params }) => {
    await delay(200);
    const idx = assemblies.findIndex((a) => a.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    assemblies[idx] = { ...assemblies[idx], status: 'in_corso' } as any;
    return HttpResponse.json(assemblies[idx]);
  }),

  // POST /assemblies/:id/resolutions
  http.post(`${BASE}/assemblies/:id/resolutions`, async ({ params, request }) => {
    await delay(200);
    const assembly = assemblies.find((a) => a.id === params.id);
    if (!assembly) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    const newRes = {
      id: `res${Date.now()}`,
      assemblyId: params.id,
      ...body,
      approved: false,
      votesFor: 0,
      votesAgainst: 0,
    };
    (assembly.resolutions ?? []).push(newRes as any);
    return HttpResponse.json(newRes, { status: 201 });
  }),

  // PATCH /assemblies/:id/resolutions/:rid
  http.patch(`${BASE}/assemblies/:id/resolutions/:rid`, async ({ params, request }) => {
    await delay(200);
    const assembly = assemblies.find((a) => a.id === params.id);
    if (!assembly) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    const resolutions = assembly.resolutions ?? [];
    const rIdx = resolutions.findIndex((r) => r.id === params.rid);
    if (rIdx === -1) return HttpResponse.json({ message: 'Resolution not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    resolutions[rIdx] = { ...resolutions[rIdx], ...body } as any;
    return HttpResponse.json(resolutions[rIdx]);
  }),

  // POST /assemblies/:id/complete
  http.post(`${BASE}/assemblies/:id/complete`, async ({ params }) => {
    await delay(200);
    const idx = assemblies.findIndex((a) => a.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    assemblies[idx] = { ...assemblies[idx], status: 'conclusa' } as any;
    return HttpResponse.json(assemblies[idx]);
  }),

  // GET /assemblies/:id/agenda-items
  http.get(`${BASE}/assemblies/:id/agenda-items`, async ({ params }) => {
    await delay(200);
    const items = [
      { id: 'ai1', assemblyId: params.id, title: 'Approvazione bilancio consuntivo', order: 1 },
      { id: 'ai2', assemblyId: params.id, title: 'Approvazione bilancio preventivo', order: 2 },
      { id: 'ai3', assemblyId: params.id, title: 'Nomina amministratore', order: 3 },
      { id: 'ai4', assemblyId: params.id, title: 'Varie ed eventuali', order: 4 },
    ];
    return HttpResponse.json(items);
  }),

  // POST /assemblies/:id/agenda-items
  http.post(`${BASE}/assemblies/:id/agenda-items`, async ({ params, request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newItem = {
      id: `ai${Date.now()}`,
      assemblyId: params.id,
      ...body,
    };
    return HttpResponse.json(newItem, { status: 201 });
  }),

  // GET /assemblies/:id/attendance-report
  http.get(`${BASE}/assemblies/:id/attendance-report`, async ({ params }) => {
    await delay(200);
    const assembly = assemblies.find((a) => a.id === params.id);
    if (!assembly) return HttpResponse.json({ message: 'Assembly not found' }, { status: 404 });
    return HttpResponse.json({
      assemblyId: params.id,
      title: assembly.title,
      date: assembly.date,
      totalParticipants: (assembly.participants ?? []).length,
      presentCount: (assembly.participants ?? []).filter((p) => p.present).length,
      delegatedCount: (assembly.participants ?? []).filter((p) => p.delegation).length,
      absentCount: (assembly.participants ?? []).filter((p) => !p.present && !p.delegation).length,
      presentMillesimi: assembly.presentMillesimi,
      totalMillesimi: assembly.totalMillesimi,
      quorumReached: assembly.quorumReached,
      participants: assembly.participants,
    });
  }),
];
