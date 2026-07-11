import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';

const BASE = '/api/v1';

const mockConsents = {
  marketing: false,
  analytics: true,
  thirdParty: false,
  updatedAt: '2026-01-15T10:00:00Z',
};

const mockCookieConsent = {
  necessary: true,
  analytics: true,
  marketing: false,
  preferences: true,
  updatedAt: '2026-03-01T00:00:00Z',
};

const mockNotificationPreferences = {
  emailRateReminder: true,
  emailDelinquencyAlert: true,
  emailAssemblyInvite: true,
  emailTicketUpdate: true,
  emailMaintenance: false,
  emailNewsletter: false,
  pushEnabled: true,
  updatedAt: '2026-02-01T00:00:00Z',
};

const mockSubProcessors = [
  {
    name: 'Amazon Web Services',
    purpose: 'Cloud infrastructure and hosting',
    location: 'EU (Frankfurt)',
    dpaUrl: 'https://aws.amazon.com/compliance/data-privacy/',
  },
  { name: 'Stripe', purpose: 'Payment processing', location: 'EU', dpaUrl: 'https://stripe.com/privacy' },
  {
    name: 'Resend',
    purpose: 'Transactional email delivery',
    location: 'US (EU data region)',
    dpaUrl: 'https://resend.com/legal/dpa',
  },
  {
    name: 'OpenAI',
    purpose: 'Document analysis and AI features',
    location: 'US (EU data processing)',
    dpaUrl: 'https://openai.com/policies/data-processing-addendum',
  },
  { name: 'Vercel', purpose: 'Frontend hosting and CDN', location: 'EU', dpaUrl: 'https://vercel.com/legal/dpa' },
];

export const gdprHandlers: HttpHandler[] = [
  // GET /auth/me/consents
  http.get(`${BASE}/auth/me/consents`, async () => {
    await delay(200);
    return HttpResponse.json(mockConsents);
  }),

  // PATCH /auth/me/consents
  http.patch(`${BASE}/auth/me/consents`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    Object.assign(mockConsents, body, { updatedAt: new Date().toISOString() });
    return HttpResponse.json(mockConsents);
  }),

  // POST /consent/cookies
  http.post(`${BASE}/consent/cookies`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    Object.assign(mockCookieConsent, body, { updatedAt: new Date().toISOString() });
    return HttpResponse.json(mockCookieConsent);
  }),

  // GET /consent/cookies
  http.get(`${BASE}/consent/cookies`, async () => {
    await delay(200);
    return HttpResponse.json(mockCookieConsent);
  }),

  // POST /auth/me/data-export
  http.post(`${BASE}/auth/me/data-export`, async () => {
    await delay(200);
    return HttpResponse.json({
      success: true,
      message: 'Data export request submitted. You will receive an email with a download link within 48 hours.',
      requestId: `export_${Date.now()}`,
      estimatedCompletion: new Date(Date.now() + 48 * 3600000).toISOString(),
    });
  }),

  // POST /auth/me/deletion-request
  http.post(`${BASE}/auth/me/deletion-request`, async () => {
    await delay(200);
    return HttpResponse.json({
      success: true,
      message: 'Account deletion request submitted. Your account will be deleted within 30 days.',
      requestId: `deletion_${Date.now()}`,
      scheduledDeletion: new Date(Date.now() + 30 * 86400000).toISOString(),
    });
  }),

  // GET /auth/me/notification-preferences
  http.get(`${BASE}/auth/me/notification-preferences`, async () => {
    await delay(200);
    return HttpResponse.json(mockNotificationPreferences);
  }),

  // PATCH /auth/me/notification-preferences
  http.patch(`${BASE}/auth/me/notification-preferences`, async ({ request }) => {
    await delay(200);
    const body = (await request.json()) as Record<string, unknown>;
    Object.assign(mockNotificationPreferences, body, { updatedAt: new Date().toISOString() });
    return HttpResponse.json(mockNotificationPreferences);
  }),

  // GET /legal/sub-processors
  http.get(`${BASE}/legal/sub-processors`, async () => {
    await delay(200);
    return HttpResponse.json(mockSubProcessors);
  }),
];
