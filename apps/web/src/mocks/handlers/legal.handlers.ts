import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';

const BASE = '/api/v1';

const subProcessors = [
  {
    id: 'sp-1',
    name: 'Vercel Inc.',
    purpose: 'Hosting e CDN',
    location: 'USA',
    gdprCompliant: true,
  },
  {
    id: 'sp-2',
    name: 'Stripe Inc.',
    purpose: 'Elaborazione pagamenti',
    location: 'USA',
    gdprCompliant: true,
  },
  {
    id: 'sp-3',
    name: 'Resend',
    purpose: 'Invio email transazionali',
    location: 'USA',
    gdprCompliant: true,
  },
  {
    id: 'sp-4',
    name: 'Sanity AS',
    purpose: 'CMS e gestione contenuti',
    location: 'Norvegia',
    gdprCompliant: true,
  },
];

export const legalHandlers: HttpHandler[] = [
  // GET /api/v1/legal/sub-processors
  http.get(`${BASE}/legal/sub-processors`, async () => {
    await delay(150);
    return HttpResponse.json({ data: subProcessors });
  }),
];
