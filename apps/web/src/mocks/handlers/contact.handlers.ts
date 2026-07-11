import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';

const BASE = '/api/v1';

export const contactHandlers: HttpHandler[] = [
  // POST /contact
  http.post(`${BASE}/contact`, async () => {
    await delay(200);
    return HttpResponse.json(
      { success: true, message: 'Message received. We will get back to you soon.' },
      { status: 201 },
    );
  }),
];
