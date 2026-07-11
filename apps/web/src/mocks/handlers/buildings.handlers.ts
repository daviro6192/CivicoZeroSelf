import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { buildings, units } from '../data/buildings';
import { transactions, rates } from '../data/finance';
import { delinquencies } from '../data/delinquency';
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

export const buildingsHandlers: HttpHandler[] = [
  // GET /buildings
  http.get(`${BASE}/buildings`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const city = url.searchParams.get('city')?.toLowerCase();
    let filtered = [...buildings];
    if (search) {
      filtered = filtered.filter(
        (b) => b.name.toLowerCase().includes(search) || b.address.toLowerCase().includes(search),
      );
    }
    if (city) {
      filtered = filtered.filter((b) => b.city.toLowerCase() === city);
    }
    return HttpResponse.json(paginate(filtered, url));
  }),

  // POST /buildings
  http.post(`${BASE}/buildings`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newBuilding = {
      id: `b${Date.now()}`,
      ...body,
      balance: 0,
      reserveFund: 0,
      delinquencyTotal: 0,
      studioId: 's1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    buildings.push(newBuilding as any);
    return HttpResponse.json(newBuilding, { status: 201 });
  }),

  // GET /buildings/:id
  http.get(`${BASE}/buildings/:id`, async ({ params }) => {
    await delay(200);
    const building = buildings.find((b) => b.id === params.id);
    if (!building) return HttpResponse.json({ message: 'Building not found' }, { status: 404 });
    return HttpResponse.json(building);
  }),

  // PATCH /buildings/:id
  http.patch(`${BASE}/buildings/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = buildings.findIndex((b) => b.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Building not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    buildings[idx] = { ...buildings[idx], ...body, updatedAt: new Date().toISOString() } as any;
    return HttpResponse.json(buildings[idx]);
  }),

  // DELETE /buildings/:id
  http.delete(`${BASE}/buildings/:id`, async ({ params }) => {
    await delay(200);
    const idx = buildings.findIndex((b) => b.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Building not found' }, { status: 404 });
    buildings.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // GET /buildings/:id/units
  http.get(`${BASE}/buildings/:id/units`, async ({ params, request }) => {
    await delay(200);
    const url = new URL(request.url);
    const buildingUnits = units.filter((u) => u.buildingId === params.id);
    const enriched = buildingUnits.map((u) => ({
      ...u,
      condomini: u.condomini.map((uc) => {
        const condo = condomini.find((c) => c.id === uc.condominoId);
        return {
          id: `${u.id}-${uc.condominoId}`,
          condominoId: uc.condominoId,
          condominoName: condo ? `${condo.firstName} ${condo.lastName}` : 'N/A',
          titolo: uc.titolo,
        };
      }),
      createdAt: '2025-01-01T00:00:00Z',
    }));
    return HttpResponse.json(paginate(enriched, url));
  }),

  // POST /buildings/:id/units
  http.post(`${BASE}/buildings/:id/units`, async ({ params, request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newUnit = {
      id: `u${Date.now()}`,
      buildingId: params.id,
      ...body,
      createdAt: new Date().toISOString(),
    };
    units.push(newUnit as any);
    return HttpResponse.json(newUnit, { status: 201 });
  }),

  // GET /buildings/:id/dashboard
  http.get(`${BASE}/buildings/:id/dashboard`, async ({ params }) => {
    await delay(200);
    const building = buildings.find((b) => b.id === params.id);
    if (!building) return HttpResponse.json({ message: 'Building not found' }, { status: 404 });
    const buildingUnits = units.filter((u) => u.buildingId === params.id);
    const buildingTransactions = transactions.filter((t) => t.buildingId === params.id);
    const buildingRates = rates.filter((r) => r.buildingId === params.id);
    const buildingDelinquencies = delinquencies.filter((d) => d.buildingId === params.id);
    return HttpResponse.json({
      building,
      unitsCount: buildingUnits.length,
      transactionsCount: buildingTransactions.length,
      ratesCount: buildingRates.length,
      paidRates: buildingRates.filter((r) => r.status === 'paid').length,
      unpaidRates: buildingRates.filter((r) => r.status !== 'paid').length,
      delinquenciesCount: buildingDelinquencies.length,
      totalDelinquency: buildingDelinquencies.reduce((s, d) => s + d.totalOwed, 0),
    });
  }),

  // GET /buildings/:id/transactions
  http.get(`${BASE}/buildings/:id/transactions`, async ({ params, request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const type = url.searchParams.get('type');
    let filtered = transactions.filter((t) => t.buildingId === params.id);
    if (search) filtered = filtered.filter((t) => t.description.toLowerCase().includes(search));
    if (type) filtered = filtered.filter((t) => t.type === type);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /buildings/:id/rates
  http.get(`${BASE}/buildings/:id/rates`, async ({ params, request }) => {
    await delay(200);
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    let filtered = rates.filter((r) => r.buildingId === params.id);
    if (status) filtered = filtered.filter((r) => r.status === status);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // POST /buildings/:id/rates/generate
  http.post(`${BASE}/buildings/:id/rates/generate`, async ({ params, request }) => {
    await delay(200);
    const body = (await request.json()) as { year: number; quarter: string };
    const buildingUnits = units.filter((u) => u.buildingId === params.id);
    const generated = buildingUnits.map((u) => {
      const titolari = u.condomini
        .map((uc) => {
          const c = condomini.find((co) => co.id === uc.condominoId);
          return c ? `${c.firstName} ${c.lastName}` : '';
        })
        .filter(Boolean)
        .join(', ');
      return {
        id: `r${Date.now()}-${u.id}`,
        unitId: u.id,
        titolariNames: titolari || 'N/A',
        buildingId: params.id,
        unitNumber: u.number,
        millesimi: u.millesimi,
        year: body.year,
        quarter: body.quarter,
        amount: Math.round(u.millesimi * 7 * 100) / 100,
        paidAmount: 0,
        lateInterestAmount: 0,
        dueDate: `${body.year}-06-30`,
        status: 'unpaid',
        createdAt: new Date().toISOString(),
      };
    });
    rates.push(...(generated as any[]));
    return HttpResponse.json({ generated: generated.length, rates: generated }, { status: 201 });
  }),

  // GET /buildings/:id/balance-sheets
  http.get(`${BASE}/buildings/:id/balance-sheets`, async ({ params }) => {
    await delay(200);
    const sheets = [
      {
        id: 'bs1',
        buildingId: params.id,
        year: 2025,
        type: 'consuntivo',
        total: 26000,
        uploadedBy: '1',
        lines: [
          { id: 'l1', category: 'Pulizie', amount: 5760 },
          { id: 'l2', category: 'Manutenzione', amount: 7800 },
          { id: 'l3', category: 'Utenze', amount: 3840 },
          { id: 'l4', category: 'Assicurazione', amount: 2400 },
          { id: 'l5', category: 'Ascensore', amount: 3600 },
          { id: 'l6', category: 'Compenso Amm.', amount: 2600 },
        ],
        createdAt: '2026-01-15T10:00:00Z',
      },
      {
        id: 'bs2',
        buildingId: params.id,
        year: 2026,
        type: 'preventivo',
        total: 28000,
        uploadedBy: '1',
        lines: [
          { id: 'l7', category: 'Pulizie', amount: 5760 },
          { id: 'l8', category: 'Manutenzione', amount: 8400 },
          { id: 'l9', category: 'Utenze', amount: 4200 },
          { id: 'l10', category: 'Assicurazione', amount: 2400 },
          { id: 'l11', category: 'Ascensore', amount: 4200 },
          { id: 'l12', category: 'Compenso Amm.', amount: 3040 },
        ],
        createdAt: '2026-02-01T09:00:00Z',
      },
    ];
    return HttpResponse.json(sheets);
  }),

  // GET /buildings/:id/delinquencies
  http.get(`${BASE}/buildings/:id/delinquencies`, async ({ params, request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filtered = delinquencies.filter((d) => d.buildingId === params.id);
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /buildings/:id/credit-notes
  http.get(`${BASE}/buildings/:id/credit-notes`, async ({ params }) => {
    await delay(200);
    const notes = [
      {
        id: 'cn1',
        amount: 120.0,
        description: 'Conguaglio riscaldamento 2025',
        condominoId: '20',
        condominoName: 'Giuseppe Rossi',
        type: 'conguaglio',
        buildingId: params.id,
        createdAt: '2026-02-15T10:00:00Z',
      },
    ];
    return HttpResponse.json(notes.filter((n) => n.buildingId === params.id));
  }),

  // POST /buildings/:id/bulk-import
  http.post(`${BASE}/buildings/:id/bulk-import`, async ({ params, request }) => {
    await delay(300);
    const body = (await request.json()) as {
      units?: { number: string }[];
      condomini?: { email: string; unitNumber: string }[];
    };
    const buildingId = params.id as string;
    const incomingUnits = body.units ?? [];
    const incomingCondomini = body.condomini ?? [];
    const errors: { scope: string; rowIndex: number; identifier?: string; message: string }[] = [];

    const existingUnitNumbers = new Set(units.filter((u) => u.buildingId === buildingId).map((u) => u.number));
    const fileUnitNumbers = new Set<string>();
    incomingUnits.forEach((u, i) => {
      if (existingUnitNumbers.has(u.number)) {
        errors.push({
          scope: 'unit',
          rowIndex: i,
          identifier: u.number,
          message: `Unita ${u.number} gia presente nel condominio`,
        });
      }
      if (fileUnitNumbers.has(u.number)) {
        errors.push({
          scope: 'unit',
          rowIndex: i,
          identifier: u.number,
          message: `Unita ${u.number} duplicata nel file`,
        });
      } else {
        fileUnitNumbers.add(u.number);
      }
    });
    incomingCondomini.forEach((c, i) => {
      if (!fileUnitNumbers.has(c.unitNumber) && !existingUnitNumbers.has(c.unitNumber)) {
        errors.push({
          scope: 'condomino',
          rowIndex: i,
          identifier: c.email,
          message: `Unita ${c.unitNumber} non trovata nel file ne nel condominio`,
        });
      }
    });

    if (errors.length > 0) {
      return HttpResponse.json({ unitsCreated: 0, condominiCreated: 0, errors });
    }
    return HttpResponse.json({
      unitsCreated: incomingUnits.length,
      condominiCreated: incomingCondomini.length,
      errors: [],
    });
  }),
];
