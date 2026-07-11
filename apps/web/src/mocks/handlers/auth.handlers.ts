import { http, HttpResponse } from 'msw';
import type { UserProfileDto } from '@civicozero/shared/dto/auth';

const MOCK_ACCESS_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwicm9sZSI6ImFkbWluIiwic3R1ZGlvSWQiOiJzMSIsImlhdCI6MTcxMTcwMDAwMH0.mock';

const defaultUser: UserProfileDto = {
  id: '1',
  firstName: 'Marco',
  lastName: 'Bianchi',
  email: 'admin@demo.civicozero.app',
  phone: '+39 02 1234567',
  role: 'admin',
  studioId: 's1',
  isActive: true,
  totpEnabled: false,
  email2faEnabled: false,
  onboardingCompleted: true,
  createdAt: '2025-01-15T10:00:00Z',
};

const mockUsers: Record<string, UserProfileDto> = {
  'admin@demo.civicozero.app': {
    id: '1',
    firstName: 'Marco',
    lastName: 'Bianchi',
    email: 'admin@demo.civicozero.app',
    phone: '+39 02 1234567',
    role: 'admin',
    studioId: 's1',
    isActive: true,
    totpEnabled: false,
    email2faEnabled: false,
    onboardingCompleted: true,
    createdAt: '2025-01-15T10:00:00Z',
  },
  'staff@demo.civicozero.app': {
    id: '10',
    firstName: 'Laura',
    lastName: 'Verdi',
    email: 'staff@demo.civicozero.app',
    phone: '+39 02 7654321',
    role: 'staff',
    studioId: 's1',
    isActive: true,
    totpEnabled: false,
    email2faEnabled: false,
    onboardingCompleted: true,
    createdAt: '2025-04-01T09:00:00Z',
  },
  'condomino@demo.civicozero.app': {
    id: '20',
    firstName: 'Giuseppe',
    lastName: 'Rossi',
    email: 'condomino@demo.civicozero.app',
    phone: '+39 333 1112222',
    role: 'condomino',
    studioId: 's1',
    isActive: true,
    totpEnabled: false,
    email2faEnabled: false,
    onboardingCompleted: true,
    createdAt: '2025-06-01T10:00:00Z',
  },
  'supplier@demo.civicozero.app': {
    id: '30',
    firstName: 'Andrea',
    lastName: 'Neri',
    email: 'supplier@demo.civicozero.app',
    phone: '+39 02 9876543',
    role: 'supplier',
    studioId: 's1',
    isActive: true,
    totpEnabled: false,
    email2faEnabled: false,
    onboardingCompleted: true,
    createdAt: '2025-07-01T10:00:00Z',
  },
  'superuser@demo.civicozero.app': {
    id: '99',
    firstName: 'Admin',
    lastName: 'Sistema',
    email: 'superuser@demo.civicozero.app',
    role: 'superuser',
    isActive: true,
    totpEnabled: false,
    email2faEnabled: false,
    onboardingCompleted: true,
    createdAt: '2025-01-01T00:00:00Z',
  },
};

let currentUser: UserProfileDto = defaultUser;

export const authHandlers = [
  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as { email?: string };
    const email = body.email ?? '';
    currentUser = mockUsers[email] ?? defaultUser;
    return HttpResponse.json({ accessToken: MOCK_ACCESS_TOKEN });
  }),

  http.post('/api/auth/register', () => {
    return HttpResponse.json({ accessToken: MOCK_ACCESS_TOKEN }, { status: 201 });
  }),

  http.get('/api/auth/me', () => {
    return HttpResponse.json(currentUser);
  }),

  http.post('/api/auth/refresh', () => {
    return HttpResponse.json({ accessToken: MOCK_ACCESS_TOKEN });
  }),

  http.post('/api/auth/logout', () => {
    return new HttpResponse(null, { status: 204 });
  }),
];
