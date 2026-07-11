import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { units } from '../data/buildings';
import { condomini } from '../data/users';

const BASE = '/api/v1';

function expandCondomini(unit: (typeof units)[number]): {
  id: string;
  condominoId: string;
  condominoName: string;
  titolo: string;
  isMain: boolean;
}[] {
  return unit.condomini.map((uc) => {
    const condo = condomini.find((c) => c.id === uc.condominoId);
    return {
      id: `${unit.id}-${uc.condominoId}`,
      condominoId: uc.condominoId,
      condominoName: condo ? `${condo.firstName} ${condo.lastName}` : 'N/A',
      titolo: uc.titolo,
      isMain: uc.isMain,
    };
  });
}

export const unitsHandlers: HttpHandler[] = [
  http.get(`${BASE}/buildings/:id/units/:uid`, async ({ params }) => {
    await delay(200);
    const unit = units.find((u) => u.buildingId === params.id && u.id === params.uid);
    if (!unit) return HttpResponse.json({ message: 'Unit not found' }, { status: 404 });
    return HttpResponse.json({
      ...unit,
      condomini: expandCondomini(unit),
      createdAt: '2025-01-01T00:00:00Z',
    });
  }),

  http.patch(`${BASE}/buildings/:id/units/:uid`, async ({ params, request }) => {
    await delay(200);
    const idx = units.findIndex((u) => u.buildingId === params.id && u.id === params.uid);
    if (idx === -1) return HttpResponse.json({ message: 'Unit not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    units[idx] = { ...units[idx], ...body } as (typeof units)[number];
    return HttpResponse.json({
      ...units[idx],
      condomini: expandCondomini(units[idx]),
      createdAt: '2025-01-01T00:00:00Z',
    });
  }),

  http.delete(`${BASE}/buildings/:id/units/:uid`, async ({ params }) => {
    await delay(200);
    const idx = units.findIndex((u) => u.buildingId === params.id && u.id === params.uid);
    if (idx === -1) return HttpResponse.json({ message: 'Unit not found' }, { status: 404 });
    units.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${BASE}/units/:id/condomini`, async ({ params, request }) => {
    await delay(200);
    const idx = units.findIndex((u) => u.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Unit not found' }, { status: 404 });
    const body = (await request.json()) as { condominoId?: string; titolo: string };
    if (!body.condominoId) return HttpResponse.json({ message: 'condominoId required' }, { status: 400 });
    units[idx]!.condomini.push({ condominoId: body.condominoId, titolo: body.titolo as never, isMain: false });
    return HttpResponse.json({
      ...units[idx],
      condomini: expandCondomini(units[idx]!),
      createdAt: '2025-01-01T00:00:00Z',
    });
  }),

  http.patch(`${BASE}/units/:id/condomini/:cid`, async ({ params, request }) => {
    await delay(200);
    const idx = units.findIndex((u) => u.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Unit not found' }, { status: 404 });
    const body = (await request.json()) as { titolo?: string; isMain?: boolean };
    const cIdx = units[idx]!.condomini.findIndex((uc) => uc.condominoId === params.cid);
    if (cIdx === -1) return HttpResponse.json({ message: 'Titolare not found' }, { status: 404 });
    if (body.titolo !== undefined) {
      units[idx]!.condomini[cIdx]!.titolo = body.titolo as never;
    }
    if (body.isMain === true) {
      const targetTitolo = units[idx]!.condomini[cIdx]!.titolo as string;
      const ownerGroup = new Set(['proprietario', 'comproprietario']);
      const tenantGroup = new Set(['affittuario', 'comodatario']);
      let group: Set<string> | null = null;
      if (ownerGroup.has(targetTitolo)) {
        group = ownerGroup;
      } else if (tenantGroup.has(targetTitolo)) {
        group = tenantGroup;
      }
      if (group) {
        units[idx]!.condomini.forEach((uc, i) => {
          if (group.has(uc.titolo as string)) {
            (units[idx]!.condomini[i] as { isMain: boolean }).isMain = i === cIdx;
          }
        });
      }
    }
    return HttpResponse.json({
      ...units[idx],
      condomini: expandCondomini(units[idx]!),
      createdAt: '2025-01-01T00:00:00Z',
    });
  }),

  http.delete(`${BASE}/units/:id/condomini/:cid`, async ({ params }) => {
    await delay(200);
    const idx = units.findIndex((u) => u.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Unit not found' }, { status: 404 });
    units[idx]!.condomini = units[idx]!.condomini.filter((uc) => uc.condominoId !== params.cid);
    return HttpResponse.json({
      ...units[idx],
      condomini: expandCondomini(units[idx]!),
      createdAt: '2025-01-01T00:00:00Z',
    });
  }),
];
