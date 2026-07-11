import type { UserProfileDto } from '@civicozero/shared/dto/auth';
import type { StudioResponseDto, StaffResponseDto } from '@civicozero/shared/dto/studio';

// --- Studios ---

export const studios: StudioResponseDto[] = [
  {
    id: 's1',
    name: 'Studio Bianchi Amministrazioni',
    city: 'Milano',
    address: 'Via Dante 10, 20121 Milano',
    phone: '+39 02 1234567',
    email: 'info@studiobianchi.it',
    plan: 'pro',
    delinquencyReminderDays: 7,
    createdAt: '2025-01-01T08:00:00Z',
  },
  {
    id: 's2',
    name: 'Moretti Gestioni Immobiliari',
    city: 'Roma',
    address: 'Via del Corso 120, 00186 Roma',
    phone: '+39 06 7654321',
    email: 'info@gestionemoretti.it',
    plan: 'free',
    delinquencyReminderDays: 7,
    createdAt: '2025-02-15T09:00:00Z',
  },
  {
    id: 's3',
    name: 'Colombo & Associati',
    city: 'Torino',
    address: 'Corso Francia 45, 10138 Torino',
    phone: '+39 011 9876543',
    email: 'info@colomboamm.it',
    plan: 'pro',
    delinquencyReminderDays: 7,
    createdAt: '2025-03-01T10:00:00Z',
  },
];

// --- Admins ---

export const admins: UserProfileDto[] = [
  {
    id: '1',
    firstName: 'Marco',
    lastName: 'Bianchi',
    email: 'marco.bianchi@studiobianchi.it',
    phone: '+39 02 1234567',
    role: 'admin',
    studioId: 's1',
    isActive: true,
    totpEnabled: false,
    email2faEnabled: false,
    onboardingCompleted: true,
    createdAt: '2025-01-15T10:00:00Z',
  },
  {
    id: '2',
    firstName: 'Francesca',
    lastName: 'Moretti',
    email: 'f.moretti@gestionemoretti.it',
    phone: '+39 06 7654321',
    role: 'admin',
    studioId: 's2',
    isActive: true,
    totpEnabled: false,
    email2faEnabled: false,
    onboardingCompleted: true,
    createdAt: '2025-02-20T09:00:00Z',
  },
  {
    id: '3',
    firstName: 'Roberto',
    lastName: 'Colombo',
    email: 'r.colombo@colomboamm.it',
    phone: '+39 011 9876543',
    role: 'admin',
    studioId: 's3',
    isActive: true,
    totpEnabled: true,
    email2faEnabled: false,
    onboardingCompleted: true,
    createdAt: '2025-03-05T10:00:00Z',
  },
];

// --- Staff ---

export const staff: StaffResponseDto[] = [
  {
    id: '10',
    firstName: 'Laura',
    lastName: 'Verdi',
    email: 'laura.verdi@studiobianchi.it',
    role: 'staff',
    isActive: true,
    createdAt: '2025-04-01T09:00:00Z',
  },
  {
    id: '11',
    firstName: 'Paolo',
    lastName: 'Fontana',
    email: 'p.fontana@studiobianchi.it',
    role: 'staff',
    isActive: true,
    createdAt: '2025-05-10T08:30:00Z',
  },
];

// --- Condomini ---

interface MockCondomino {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  buildingId: string;
  unitId: string;
  millesimi: number;
}

export const condomini: MockCondomino[] = [
  {
    id: '20',
    firstName: 'Giuseppe',
    lastName: 'Rossi',
    email: 'giuseppe.rossi@email.it',
    phone: '+39 333 1112222',
    buildingId: 'b1',
    unitId: 'u1',
    millesimi: 125,
  },
  {
    id: '20b',
    firstName: 'Giuseppe',
    lastName: 'Rossi',
    email: 'giuseppe.rossi@email.it',
    phone: '+39 333 1112222',
    buildingId: 'b2',
    unitId: 'u10',
    millesimi: 92,
  },
  {
    id: '20c',
    firstName: 'Giuseppe',
    lastName: 'Rossi',
    email: 'giuseppe.rossi@email.it',
    phone: '+39 333 1112222',
    buildingId: 'b4',
    unitId: 'u29',
    millesimi: 110,
  },
  {
    id: '21',
    firstName: 'Maria',
    lastName: 'Esposito',
    email: 'maria.esposito@email.it',
    phone: '+39 338 3334444',
    buildingId: 'b1',
    unitId: 'u2',
    millesimi: 98,
  },
  {
    id: '22',
    firstName: 'Antonio',
    lastName: 'Ferrari',
    email: 'a.ferrari@email.it',
    phone: '+39 347 5556666',
    buildingId: 'b1',
    unitId: 'u3',
    millesimi: 150,
  },
  {
    id: '23',
    firstName: 'Lucia',
    lastName: 'Romano',
    email: 'l.romano@email.it',
    phone: '+39 340 7778888',
    buildingId: 'b1',
    unitId: 'u4',
    millesimi: 112,
  },
  {
    id: '24',
    firstName: 'Giovanni',
    lastName: 'Conti',
    email: 'g.conti@email.it',
    phone: '+39 329 9990000',
    buildingId: 'b2',
    unitId: 'u11',
    millesimi: 88,
  },
  {
    id: '25',
    firstName: 'Anna',
    lastName: 'Mancini',
    email: 'a.mancini@email.it',
    phone: '+39 320 1113333',
    buildingId: 'b2',
    unitId: 'u12',
    millesimi: 145,
  },
  {
    id: '26',
    firstName: 'Carlo',
    lastName: 'Ricci',
    email: 'c.ricci@email.it',
    phone: '+39 345 2224444',
    buildingId: 'b3',
    unitId: 'u23',
    millesimi: 200,
  },
  {
    id: '27',
    firstName: 'Paola',
    lastName: 'Greco',
    email: 'p.greco@email.it',
    phone: '+39 335 5557777',
    buildingId: 'b3',
    unitId: 'u19',
    millesimi: 82,
  },
];

// --- Supplier Users (not the supplier entity — these are login accounts) ---

interface MockSupplierUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
}

export const supplierUsers: MockSupplierUser[] = [
  { id: '30', firstName: 'Andrea', lastName: 'Neri', email: 'info@idraulicaneri.it', company: 'Idraulica Neri S.r.l.' },
  {
    id: '31',
    firstName: 'Stefano',
    lastName: 'Galli',
    email: 'info@gallielettrici.it',
    company: 'Galli Impianti Elettrici',
  },
];
