import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { notifications } from '../data/notifications';

const BASE = '/api/v1';

export const notificationsHandlers: HttpHandler[] = [
  // GET /notifications
  http.get(`${BASE}/notifications`, async () => {
    await delay(200);
    return HttpResponse.json(notifications);
  }),

  // PATCH /notifications/:id/read
  http.patch(`${BASE}/notifications/:id/read`, async ({ params }) => {
    await delay(200);
    const idx = notifications.findIndex((n) => n.id === params.id);
    if (idx === -1) return HttpResponse.json({ message: 'Notification not found' }, { status: 404 });
    (notifications as any[])[idx] = { ...notifications[idx], read: true };
    return HttpResponse.json(notifications[idx]);
  }),

  // POST /notifications/read-all
  http.post(`${BASE}/notifications/read-all`, async () => {
    await delay(200);
    notifications.forEach((n, i) => {
      (notifications as any[])[i] = { ...n, read: true };
    });
    return HttpResponse.json({ success: true });
  }),

  // GET /notifications/unread-count
  http.get(`${BASE}/notifications/unread-count`, async () => {
    await delay(200);
    const count = notifications.filter((n) => !n.read).length;
    return HttpResponse.json({ count });
  }),
];
