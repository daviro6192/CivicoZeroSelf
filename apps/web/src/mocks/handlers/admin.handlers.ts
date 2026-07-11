import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { studios, admins } from '../data/users';
import { plans } from '../data/plans';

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

const mockSubscriptions = [
  {
    id: 'sub1',
    studioId: 's1',
    studioName: 'Studio Bianchi Amministrazioni',
    planId: 'plan_pro',
    planName: 'Pro',
    status: 'active',
    startDate: '2025-01-01T00:00:00Z',
  },
  {
    id: 'sub2',
    studioId: 's2',
    studioName: 'Moretti Gestioni Immobiliari',
    planId: 'plan_free',
    planName: 'Freemium',
    status: 'active',
    startDate: '2025-02-15T00:00:00Z',
  },
  {
    id: 'sub3',
    studioId: 's3',
    studioName: 'Colombo & Associati',
    planId: 'plan_pro',
    planName: 'Pro',
    status: 'active',
    startDate: '2025-03-01T00:00:00Z',
  },
];

const mockPayments = [
  {
    id: 'ap1',
    studioId: 's1',
    studioName: 'Studio Bianchi',
    amount: 29,
    currency: 'eur',
    status: 'succeeded',
    date: '2026-03-01T00:00:00Z',
  },
  {
    id: 'ap2',
    studioId: 's3',
    studioName: 'Colombo & Associati',
    amount: 29,
    currency: 'eur',
    status: 'succeeded',
    date: '2026-03-01T00:00:00Z',
  },
  {
    id: 'ap3',
    studioId: 's1',
    studioName: 'Studio Bianchi',
    amount: 29,
    currency: 'eur',
    status: 'succeeded',
    date: '2026-02-01T00:00:00Z',
  },
];

export const adminHandlers: HttpHandler[] = [
  // GET /admin/studios
  http.get(`${BASE}/admin/studios`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    let filtered = studios.map((s) => ({
      ...s,
      adminName: admins.find((a) => a.studioId === s.id)
        ? `${admins.find((a) => a.studioId === s.id)!.firstName} ${admins.find((a) => a.studioId === s.id)!.lastName}`
        : 'N/A',
    }));
    if (search) filtered = filtered.filter((s) => s.name.toLowerCase().includes(search));
    return HttpResponse.json(paginate(filtered, url));
  }),

  // GET /admin/studios/:id
  http.get(`${BASE}/admin/studios/:id`, async ({ params }) => {
    await delay(200);
    const studio = studios.find((s) => s.id === params.id);
    if (!studio) return HttpResponse.json({ message: 'Studio not found' }, { status: 404 });
    const admin = admins.find((a) => a.studioId === studio.id);
    return HttpResponse.json({ ...studio, admin });
  }),

  // GET /admin/plans
  http.get(`${BASE}/admin/plans`, async () => {
    await delay(200);
    return HttpResponse.json(plans);
  }),

  // POST /admin/plans
  http.post(`${BASE}/admin/plans`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newPlan = { id: `plan_${Date.now()}`, ...body, createdAt: new Date().toISOString() };
    plans.push(newPlan as any);
    return HttpResponse.json(newPlan, { status: 201 });
  }),

  // PATCH /admin/plans/:id
  http.patch(`${BASE}/admin/plans/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = plans.findIndex((p) => p.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Plan not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    plans[idx] = { ...plans[idx], ...body } as any;
    return HttpResponse.json(plans[idx]);
  }),

  // DELETE /admin/plans/:id
  http.delete(`${BASE}/admin/plans/:id`, async ({ params }) => {
    await delay(200);
    const idx = plans.findIndex((p) => p.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Plan not found' }, { status: 404 });
    plans.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // GET /admin/subscriptions
  http.get(`${BASE}/admin/subscriptions`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    return HttpResponse.json(paginate(mockSubscriptions, url));
  }),

  // GET /admin/payments
  http.get(`${BASE}/admin/payments`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    return HttpResponse.json(paginate(mockPayments, url));
  }),

  // GET /admin/ai-usage
  http.get(`${BASE}/admin/ai-usage`, async () => {
    await delay(200);
    return HttpResponse.json({
      totalRequests: 156,
      totalTokens: 245000,
      byStudio: [
        { studioId: 's1', studioName: 'Studio Bianchi', requests: 89, tokens: 142000 },
        { studioId: 's3', studioName: 'Colombo & Associati', requests: 67, tokens: 103000 },
      ],
      byType: [
        { type: 'document-analysis', count: 62, tokens: 98000 },
        { type: 'bank-parsing', count: 34, tokens: 54000 },
        { type: 'balance-summary', count: 28, tokens: 45000 },
        { type: 'preventivo-summary', count: 18, tokens: 29000 },
        { type: 'bulk-import', count: 14, tokens: 19000 },
      ],
    });
  }),

  // GET /admin/queues
  http.get(`${BASE}/admin/queues`, async () => {
    await delay(200);
    return HttpResponse.json({
      email: { waiting: 2, active: 0, completed: 458, failed: 3 },
      ai: { waiting: 0, active: 1, completed: 156, failed: 2 },
      notifications: { waiting: 5, active: 0, completed: 1200, failed: 8 },
    });
  }),

  // GET /admin/system
  http.get(`${BASE}/admin/system`, async () => {
    await delay(200);
    return HttpResponse.json({
      version: '1.0.0',
      uptime: 864000,
      environment: 'production',
      database: { status: 'healthy', connections: 12, size: '245 MB' },
      redis: { status: 'healthy', memory: '64 MB', keys: 1250 },
      storage: { used: '12.5 GB', total: '100 GB', percentage: 12.5 },
    });
  }),

  // GET /admin/email-queue
  http.get(`${BASE}/admin/email-queue`, async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const queue = [
      {
        id: 'aeq1',
        to: 'g.conti@email.it',
        subject: 'Sollecito pagamento',
        status: 'sent',
        studioId: 's1',
        sentAt: '2026-03-01T09:30:00Z',
      },
      {
        id: 'aeq2',
        to: 'p.greco@email.it',
        subject: 'Convocazione assemblea',
        status: 'pending',
        studioId: 's1',
        createdAt: '2026-03-20T11:00:00Z',
      },
      {
        id: 'aeq3',
        to: 'info@example.com',
        subject: 'Welcome',
        status: 'failed',
        studioId: 's2',
        error: 'SMTP timeout',
        createdAt: '2026-03-19T14:00:00Z',
      },
    ];
    return HttpResponse.json(paginate(queue, url));
  }),
];
