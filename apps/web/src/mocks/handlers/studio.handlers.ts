import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { studios, staff } from '../data/users';

const BASE = '/api/v1';

const mockBranding = {
  primaryColor: '#1976d2',
  logo: null,
  favicon: null,
  studioName: 'Studio Bianchi Amministrazioni',
};

const mockSmtp = {
  host: 'smtp.studiobianchi.it',
  port: 587,
  secure: true,
  user: 'noreply@studiobianchi.it',
  fromName: 'Studio Bianchi',
  fromEmail: 'noreply@studiobianchi.it',
  configured: true,
};

const mockEmailTemplates = [
  {
    slug: 'welcome',
    name: 'Welcome Email',
    subject: 'Benvenuto in CivicoZero',
    body: '<h1>Benvenuto!</h1>',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    slug: 'rate-reminder',
    name: 'Rate Reminder',
    subject: 'Promemoria rata condominiale',
    body: '<h1>Promemoria</h1>',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    slug: 'assembly-invite',
    name: 'Assembly Invitation',
    subject: 'Convocazione assemblea',
    body: '<h1>Convocazione</h1>',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    slug: 'delinquency-notice',
    name: 'Delinquency Notice',
    subject: 'Sollecito pagamento',
    body: '<h1>Sollecito</h1>',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    slug: 'ticket-update',
    name: 'Ticket Update',
    subject: 'Aggiornamento segnalazione',
    body: '<h1>Aggiornamento</h1>',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

const mockLegalDocs: Record<
  string,
  { type: string; title: string; content: string; version: string; updatedAt: string }
> = {
  'terms-of-service': {
    type: 'terms-of-service',
    title: 'Terms of Service',
    content: 'Terms of Service content...',
    version: '1.0',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  'privacy-policy': {
    type: 'privacy-policy',
    title: 'Privacy Policy',
    content: 'Privacy Policy content...',
    version: '1.0',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  'cookie-policy': {
    type: 'cookie-policy',
    title: 'Cookie Policy',
    content: 'Cookie Policy content...',
    version: '1.0',
    updatedAt: '2026-01-01T00:00:00Z',
  },
};

export const studioHandlers: HttpHandler[] = [
  // GET /studio
  http.get(`${BASE}/studio`, async () => {
    await delay(200);
    return HttpResponse.json(studios[0]);
  }),

  // PATCH /studio
  http.patch(`${BASE}/studio`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    Object.assign(studios[0]!, body);
    return HttpResponse.json(studios[0]);
  }),

  // GET /studio/branding
  http.get(`${BASE}/studio/branding`, async () => {
    await delay(200);
    return HttpResponse.json(mockBranding);
  }),

  // PATCH /studio/branding
  http.patch(`${BASE}/studio/branding`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    Object.assign(mockBranding, body);
    return HttpResponse.json(mockBranding);
  }),

  // GET /studio/smtp
  http.get(`${BASE}/studio/smtp`, async () => {
    await delay(200);
    return HttpResponse.json(mockSmtp);
  }),

  // PATCH /studio/smtp
  http.patch(`${BASE}/studio/smtp`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    Object.assign(mockSmtp, body);
    return HttpResponse.json(mockSmtp);
  }),

  // POST /studio/smtp/test
  http.post(`${BASE}/studio/smtp/test`, async () => {
    await delay(200);
    return HttpResponse.json({ success: true, message: 'Test email sent successfully' });
  }),

  // GET /studio/staff
  http.get(`${BASE}/studio/staff`, async () => {
    await delay(200);
    return HttpResponse.json(staff);
  }),

  // POST /studio/staff/invite
  http.post(`${BASE}/studio/staff/invite`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    const newStaff = {
      id: `${Date.now()}`,
      firstName: body.firstName as string,
      lastName: body.lastName as string,
      email: body.email as string,
      role: 'staff',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    staff.push(newStaff as any);
    return HttpResponse.json(newStaff, { status: 201 });
  }),

  // PATCH /studio/staff/:id
  http.patch(`${BASE}/studio/staff/:id`, async ({ params, request }) => {
    await delay(200);
    const idx = staff.findIndex((s) => s.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Staff not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    staff[idx] = { ...staff[idx], ...body } as any;
    return HttpResponse.json(staff[idx]);
  }),

  // DELETE /studio/staff/:id
  http.delete(`${BASE}/studio/staff/:id`, async ({ params }) => {
    await delay(200);
    const idx = staff.findIndex((s) => s.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Staff not found' }, { status: 404 });
    staff.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // GET /studio/templates
  http.get(`${BASE}/studio/templates`, async () => {
    await delay(200);
    return HttpResponse.json(mockEmailTemplates);
  }),

  // GET /studio/templates/:slug
  http.get(`${BASE}/studio/templates/:slug`, async ({ params }) => {
    await delay(200);
    const tpl = mockEmailTemplates.find((t) => t.slug === params.slug);
    if (!tpl) return HttpResponse.json({ message: 'Template not found' }, { status: 404 });
    return HttpResponse.json(tpl);
  }),

  // PATCH /studio/templates/:slug
  http.patch(`${BASE}/studio/templates/:slug`, async ({ params, request }) => {
    await delay(200);
    const idx = mockEmailTemplates.findIndex((t) => t.slug === params.slug);
    if (idx === -1) return HttpResponse.json({ message: 'Template not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    mockEmailTemplates[idx] = { ...mockEmailTemplates[idx], ...body, updatedAt: new Date().toISOString() } as any;
    return HttpResponse.json(mockEmailTemplates[idx]);
  }),

  // POST /studio/templates/:slug/test
  http.post(`${BASE}/studio/templates/:slug/test`, async () => {
    await delay(200);
    return HttpResponse.json({ message: 'Test email sent' });
  }),

  // GET /studio/email-queue
  http.get(`${BASE}/studio/email-queue`, async () => {
    await delay(200);
    return HttpResponse.json([
      {
        id: 'eq1',
        to: 'g.conti@email.it',
        subject: 'Sollecito pagamento',
        status: 'sent',
        sentAt: '2026-03-01T09:30:00Z',
      },
      {
        id: 'eq2',
        to: 'l.romano@email.it',
        subject: 'Promemoria rata Q1',
        status: 'sent',
        sentAt: '2026-03-15T08:00:00Z',
      },
      {
        id: 'eq3',
        to: 'p.greco@email.it',
        subject: 'Convocazione assemblea',
        status: 'pending',
        createdAt: '2026-03-20T11:00:00Z',
      },
    ]);
  }),

  // GET /studio/legal
  http.get(`${BASE}/studio/legal`, async () => {
    await delay(200);
    return HttpResponse.json(Object.values(mockLegalDocs));
  }),

  // GET /studio/legal/:type
  http.get(`${BASE}/studio/legal/:type`, async ({ params }) => {
    await delay(200);
    const doc = mockLegalDocs[params.type as string];
    if (!doc) return HttpResponse.json({ message: 'Legal doc not found' }, { status: 404 });
    return HttpResponse.json(doc);
  }),

  // PATCH /studio/legal/:type
  http.patch(`${BASE}/studio/legal/:type`, async ({ params, request }) => {
    await delay(200);
    const key = params.type as string;
    if (!mockLegalDocs[key]) return HttpResponse.json({ message: 'Legal doc not found' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    mockLegalDocs[key] = { ...mockLegalDocs[key], ...body, updatedAt: new Date().toISOString() } as any;
    return HttpResponse.json(mockLegalDocs[key]);
  }),
];
