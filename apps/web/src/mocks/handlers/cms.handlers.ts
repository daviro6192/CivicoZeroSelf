import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';

const BASE = '/api/v1';

const mockPages = [
  {
    slug: 'home',
    title: 'CivicoZero - Gestione Condominiale',
    sections: [
      {
        type: 'hero',
        title: 'Gestione condominiale semplice e moderna',
        subtitle: 'La piattaforma per amministratori di condominio',
      },
      {
        type: 'features',
        items: ['Dashboard completa', 'Gestione finanziaria', 'Portale condomini', 'Intelligenza artificiale'],
      },
    ],
    meta: {
      description: 'CivicoZero - La piattaforma per amministratori di condominio',
      keywords: 'condominio, amministratore, gestione',
    },
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    slug: 'about',
    title: 'Chi Siamo',
    sections: [
      {
        type: 'text',
        title: 'La nostra missione',
        body: 'Semplificare la gestione condominiale con tecnologia moderna.',
      },
    ],
    meta: { description: 'About CivicoZero' },
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    slug: 'pricing',
    title: 'Prezzi',
    sections: [{ type: 'pricing', plans: ['free', 'pro'] }],
    meta: { description: 'CivicoZero pricing plans' },
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

export const cmsHandlers: HttpHandler[] = [
  // GET /cms/pages
  http.get(`${BASE}/cms/pages`, async () => {
    await delay(200);
    return HttpResponse.json(mockPages);
  }),

  // GET /cms/pages/:slug
  http.get(`${BASE}/cms/pages/:slug`, async ({ params }) => {
    await delay(200);
    const page = mockPages.find((p) => p.slug === params.slug);
    if (!page) return HttpResponse.json({ message: 'Page not found' }, { status: 404 });
    return HttpResponse.json(page);
  }),
];
