import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { plans } from '../data/plans';

const BASE = '/api/v1';

export const billingHandlers: HttpHandler[] = [
  // POST /billing/checkout
  http.post(`${BASE}/billing/checkout`, async () => {
    await delay(200);
    return HttpResponse.json({
      url: 'https://checkout.stripe.com/c/pay/mock_session_id',
      sessionId: 'cs_mock_session_12345',
    });
  }),

  // GET /billing/subscription
  http.get(`${BASE}/billing/subscription`, async () => {
    await delay(200);
    return HttpResponse.json({
      id: 'sub_mock_12345',
      planId: 'plan_pro',
      planName: 'Pro',
      status: 'active',
      currentPeriodStart: '2026-03-01T00:00:00Z',
      currentPeriodEnd: '2026-04-01T00:00:00Z',
      cancelAtPeriodEnd: false,
      price: 29,
      currency: 'eur',
    });
  }),

  // GET /billing/payments
  http.get(`${BASE}/billing/payments`, async () => {
    await delay(200);
    return HttpResponse.json([
      { id: 'pay1', amount: 29, currency: 'eur', status: 'succeeded', date: '2026-03-01T00:00:00Z', invoiceUrl: '#' },
      { id: 'pay2', amount: 29, currency: 'eur', status: 'succeeded', date: '2026-02-01T00:00:00Z', invoiceUrl: '#' },
      { id: 'pay3', amount: 29, currency: 'eur', status: 'succeeded', date: '2026-01-01T00:00:00Z', invoiceUrl: '#' },
    ]);
  }),

  // POST /billing/portal
  http.post(`${BASE}/billing/portal`, async () => {
    await delay(200);
    return HttpResponse.json({
      url: 'https://billing.stripe.com/p/session/mock_portal_session',
    });
  }),

  // GET /plans
  http.get(`${BASE}/plans`, async () => {
    await delay(200);
    return HttpResponse.json(plans);
  }),
];
