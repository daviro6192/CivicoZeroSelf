import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';

const BASE = '/api/v1';

interface CookieConsent {
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
  updatedAt: string;
}

let storedConsent: CookieConsent = {
  analytics: false,
  marketing: false,
  functional: true,
  updatedAt: new Date().toISOString(),
};

export const consentHandlers: HttpHandler[] = [
  // GET /api/v1/consent/cookies
  http.get(`${BASE}/consent/cookies`, async () => {
    await delay(100);
    return HttpResponse.json(storedConsent);
  }),

  // POST /api/v1/consent/cookies
  http.post(`${BASE}/consent/cookies`, async ({ request }) => {
    await delay(150);
    const body = (await request.json()) as Partial<CookieConsent>;
    storedConsent = {
      analytics: body.analytics ?? storedConsent.analytics,
      marketing: body.marketing ?? storedConsent.marketing,
      functional: body.functional ?? storedConsent.functional,
      updatedAt: new Date().toISOString(),
    };
    return HttpResponse.json(storedConsent, { status: 200 });
  }),
];
