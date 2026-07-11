import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';

const BASE = '/api/v1';

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    interval: 'month',
    features: ['Gestione fino a 2 condomini', 'Dashboard base', 'Comunicazioni ai condomini', 'Supporto email'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 29,
    interval: 'month',
    features: [
      'Condomini illimitati',
      'Dashboard avanzata con AI',
      'Gestione documenti avanzata',
      'Report finanziari',
      'Supporto prioritario',
      'Integrazioni terze parti',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: null,
    interval: 'month',
    features: [
      'Tutto incluso in Pro',
      'SSO e accesso multi-studio',
      'SLA garantito',
      'Account manager dedicato',
      'Personalizzazioni su misura',
    ],
  },
];

export const plansHandlers: HttpHandler[] = [
  // GET /api/v1/plans (public)
  http.get(`${BASE}/plans`, async () => {
    await delay(150);
    return HttpResponse.json({ data: plans });
  }),
];
