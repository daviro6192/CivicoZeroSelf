import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { transactions, rates, expenseDistribution } from '../data/finance';

const BASE = '/api/v1';

const balanceSheets = [
  {
    id: 'bs1',
    buildingId: 'b1',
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
    buildingId: 'b1',
    year: 2026,
    type: 'preventivo',
    total: 28000,
    uploadedBy: '1',
    lines: [
      { id: 'l7', category: 'Pulizie', amount: 6000, notes: 'Contratto annuale rinnovato' },
      { id: 'l8', category: 'Manutenzione', amount: 8500, notes: 'Incluso fondo imprevisti' },
      { id: 'l9', category: 'Utenze', amount: 4200, notes: 'Adeguamento tariffe energia' },
      { id: 'l10', category: 'Assicurazione', amount: 2500, notes: 'Polizza condominiale' },
      { id: 'l11', category: 'Ascensore', amount: 3800, notes: 'Contratto manutenzione full' },
      { id: 'l12', category: 'Giardinaggio', amount: 1600, notes: 'Taglio + potatura stagionale' },
      { id: 'l13', category: 'Fondo Riserva', amount: 2000, notes: 'Accantonamento obbligatorio' },
    ],
    createdAt: '2026-02-01T09:00:00Z',
  },
];

export const financeHandlers: HttpHandler[] = [
  // GET /balance-sheets
  http.get(`${BASE}/balance-sheets`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const filtered = type ? balanceSheets.filter((s) => s.type === type) : balanceSheets;
    return HttpResponse.json(filtered);
  }),

  // GET /transactions/:id
  http.get(`${BASE}/transactions/:id`, async ({ params }) => {
    await delay(200);
    const tx = transactions.find((t) => t.id === params.id);
    if (!tx) return HttpResponse.json({ message: 'Transaction not found' }, { status: 404 });
    return HttpResponse.json(tx);
  }),

  // PATCH /transactions/:id
  http.patch(`${BASE}/transactions/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = transactions.findIndex((t) => t.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Transaction not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    transactions[idx] = { ...transactions[idx], ...body } as any;
    return HttpResponse.json(transactions[idx]);
  }),

  // GET /rates/:id
  http.get(`${BASE}/rates/:id`, async ({ params }) => {
    await delay(200);
    const rate = rates.find((r) => r.id === params.id);
    if (!rate) return HttpResponse.json({ message: 'Rate not found' }, { status: 404 });
    return HttpResponse.json(rate);
  }),

  // PATCH /rates/:id
  http.patch(`${BASE}/rates/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = rates.findIndex((r) => r.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Rate not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    rates[idx] = { ...rates[idx], ...body } as any;
    return HttpResponse.json(rates[idx]);
  }),

  // GET /balance-sheets/:id
  http.get(`${BASE}/balance-sheets/:id`, async ({ params }) => {
    await delay(200);
    const sheet = {
      id: params.id,
      buildingId: 'b1',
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
    };
    return HttpResponse.json(sheet);
  }),

  // GET /balance-sheets/distribution/:buildingId/:year
  http.get(`${BASE}/balance-sheets/distribution/:buildingId/:year`, async () => {
    await delay(200);
    return HttpResponse.json(expenseDistribution);
  }),

  // GET /credit-notes/:id
  http.get(`${BASE}/credit-notes/:id`, async ({ params }) => {
    await delay(200);
    const note = {
      id: params.id,
      amount: 120.0,
      description: 'Conguaglio riscaldamento 2025',
      condominoId: '20',
      condominoName: 'Giuseppe Rossi',
      type: 'conguaglio',
      buildingId: 'b1',
      createdAt: '2026-02-15T10:00:00Z',
    };
    return HttpResponse.json(note);
  }),
];
