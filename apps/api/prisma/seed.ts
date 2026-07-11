import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { S3Client, PutObjectCommand, HeadObjectCommand, S3ServiceException } from '@aws-sdk/client-s3';
import PDFDocument from 'pdfkit';
import { encryptBuffer } from '../src/documents/file-crypto';

const connectionString = process.env.DATABASE_URL ?? '';
const adapter = new PrismaPg(connectionString);
const prisma = new PrismaClient({ adapter });

const s3Client = new S3Client({
  endpoint: process.env.S3_ENDPOINT ?? 'http://localhost:3900',
  region: process.env.S3_REGION ?? 'garage',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY ?? '',
    secretAccessKey: process.env.S3_SECRET_KEY ?? '',
  },
  forcePathStyle: true,
});

const S3_BUCKET = process.env.S3_BUCKET_DOCUMENTS ?? 'documents';

async function generatePdf(title: string, body: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.fontSize(18).font('Helvetica-Bold').text(title);
    doc.moveDown();
    doc.fontSize(10).font('Helvetica').text(body);
    doc.end();
  });
}

async function objectExists(key: string): Promise<boolean> {
  try {
    await s3Client.send(new HeadObjectCommand({ Bucket: S3_BUCKET, Key: key }));
    return true;
  } catch (err) {
    if (err instanceof S3ServiceException && err.$metadata.httpStatusCode === 404) {
      return false;
    }
    throw err;
  }
}

async function uploadEncryptedDocument(key: string, plaintext: Buffer): Promise<void> {
  if (await objectExists(key)) {
    return;
  }
  const encrypted = encryptBuffer(plaintext);
  await s3Client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: encrypted,
      ContentType: 'application/octet-stream',
    }),
  );
}

let PWD = '';
async function initPassword(): Promise<void> {
  PWD = await bcrypt.hash('password123', 12);
}

async function main(): Promise<void> {
  await initPassword();
  console.log('Seeding database...');

  // ─── Plans ───────────────────────────────────────────────────────────────────

  const freemiumConfig = {
    price: 0,
    period: 'month' as const,
    isPublic: true,
    isDefault: true,
    maxBuildings: 1,
    maxSessions: 2,
    maxStaff: 1,
    maxStorageMb: 100,
    moduleFinance: true,
    moduleDelinquency: false,
    moduleAssemblies: false,
    moduleAi: false,
    moduleCommunications: false,
    moduleTicketing: false,
    moduleSmtpCustom: false,
    aiDocumentAnalysis: 0,
    aiBankParsing: 0,
    aiBalanceSummary: 0,
    aiPreventivoSummary: 0,
    aiBulkImport: 0,
  };

  const proConfig = {
    price: 29.9,
    period: 'month' as const,
    isPublic: true,
    isDefault: false,
    maxBuildings: 50,
    maxSessions: 5,
    maxStaff: 10,
    maxStorageMb: 5000,
    moduleFinance: true,
    moduleDelinquency: true,
    moduleAssemblies: true,
    moduleAi: true,
    moduleCommunications: true,
    moduleTicketing: true,
    moduleSmtpCustom: true,
    aiDocumentAnalysis: 50,
    aiBankParsing: 20,
    aiBalanceSummary: 10,
    aiPreventivoSummary: 10,
    aiBulkImport: 5,
  };

  const freemiumPlan = await prisma.plan.upsert({
    where: { name: 'freemium' },
    update: freemiumConfig,
    create: { name: 'freemium', ...freemiumConfig },
  });

  const proPlan = await prisma.plan.upsert({
    where: { name: 'pro' },
    update: proConfig,
    create: { name: 'pro', ...proConfig },
  });

  // ─── Studios ─────────────────────────────────────────────────────────────────

  const studio1 = await prisma.studio.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Studio Rossi Amministrazioni',
      city: 'Milano',
      address: 'Via Montenapoleone 15',
      phone: '+39 02 1234567',
      email: 'info@studiorossi.it',
      planId: proPlan.id,
    },
  });

  const studio2 = await prisma.studio.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      name: 'Studio Bianchi & Partners',
      city: 'Roma',
      address: 'Via del Corso 120',
      phone: '+39 06 7654321',
      email: 'info@studiobianchi.it',
      planId: freemiumPlan.id,
    },
  });

  // ─── Subscriptions ───────────────────────────────────────────────────────────

  const now = new Date();
  const oneMonthLater = new Date(now);
  oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);

  await prisma.subscription.upsert({
    where: { id: '00000000-0000-0000-0000-000000000010' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000010',
      studioId: studio1.id,
      planId: proPlan.id,
      status: 'active',
      currentPeriodStart: now,
      currentPeriodEnd: oneMonthLater,
    },
  });

  await prisma.subscription.upsert({
    where: { id: '00000000-0000-0000-0000-000000000011' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000011',
      studioId: studio2.id,
      planId: freemiumPlan.id,
      status: 'active',
      currentPeriodStart: now,
      currentPeriodEnd: oneMonthLater,
    },
  });

  // ─── Users ───────────────────────────────────────────────────────────────────

  // Superuser
  await prisma.user.upsert({
    where: { email: 'superuser@civicozero.dev' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000100',
      firstName: 'Super',
      lastName: 'Admin',
      email: 'superuser@civicozero.dev',
      passwordHash: PWD,
      role: 'superuser',
      isActive: true,
      onboardingCompleted: true,
    },
  });

  // Admin studio 1
  const admin1 = await prisma.user.upsert({
    where: { email: 'mario.rossi@studiorossi.it' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000101',
      firstName: 'Mario',
      lastName: 'Rossi',
      email: 'mario.rossi@studiorossi.it',
      passwordHash: PWD,
      phone: '+39 333 1111111',
      codiceFiscale: 'RSSMRA80A01F205X',
      role: 'admin',
      studioId: studio1.id,
      isActive: true,
      onboardingCompleted: true,
    },
  });

  // Staff studio 1
  await prisma.user.upsert({
    where: { email: 'lucia.verdi@studiorossi.it' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000102',
      firstName: 'Lucia',
      lastName: 'Verdi',
      email: 'lucia.verdi@studiorossi.it',
      passwordHash: PWD,
      phone: '+39 333 2222222',
      codiceFiscale: 'VRDLCU85B41F205Y',
      role: 'staff',
      studioId: studio1.id,
      isActive: true,
      onboardingCompleted: true,
    },
  });

  // Admin studio 2
  await prisma.user.upsert({
    where: { email: 'giovanni.bianchi@studiobianchi.it' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000103',
      firstName: 'Giovanni',
      lastName: 'Bianchi',
      email: 'giovanni.bianchi@studiobianchi.it',
      passwordHash: PWD,
      phone: '+39 333 3333333',
      codiceFiscale: 'BNCGVN75C15H501Z',
      role: 'admin',
      studioId: studio2.id,
      isActive: true,
      onboardingCompleted: true,
    },
  });

  // Staff studio 2
  await prisma.user.upsert({
    where: { email: 'paola.neri@studiobianchi.it' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000104',
      firstName: 'Paola',
      lastName: 'Neri',
      email: 'paola.neri@studiobianchi.it',
      passwordHash: PWD,
      phone: '+39 333 4444444',
      codiceFiscale: 'NREPLA82D55H501A',
      role: 'staff',
      studioId: studio2.id,
      isActive: true,
      onboardingCompleted: true,
    },
  });

  // ─── Buildings (4) ──────────────────────────────────────────────────────────

  const building1 = await prisma.building.upsert({
    where: { id: '00000000-0000-0000-0000-000000000201' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000201',
      name: 'Condominio Aurora',
      address: 'Via Roma 10',
      city: 'Milano',
      cap: '20121',
      cf: '92001230156',
      iban: 'IT60X0542811101000000123456',
      floors: 6,
      unitsCount: 12,
      elevator: true,
      heating: 'centralizzato',
      yearBuilt: 1965,
      fiscalYearStartMonth: 1,
      lateInterestRate: 2.5,
      balance: 15420.5,
      reserveFund: 8000,
      studioId: studio1.id,
    },
  });

  const building2 = await prisma.building.upsert({
    where: { id: '00000000-0000-0000-0000-000000000202' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000202',
      name: 'Residenza Belvedere',
      address: 'Corso Italia 45',
      city: 'Milano',
      cap: '20122',
      cf: '92001230157',
      iban: 'IT60X0542811101000000654321',
      floors: 4,
      unitsCount: 8,
      elevator: false,
      heating: 'autonomo',
      yearBuilt: 1980,
      fiscalYearStartMonth: 1,
      lateInterestRate: 2.0,
      balance: 7250.0,
      reserveFund: 3500,
      studioId: studio1.id,
    },
  });

  const building3 = await prisma.building.upsert({
    where: { id: '00000000-0000-0000-0000-000000000203' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000203',
      name: 'Palazzo Imperiale',
      address: 'Viale Europa 88',
      city: 'Roma',
      cap: '00144',
      cf: '97001230580',
      iban: 'IT60X0542811101000000789012',
      floors: 8,
      unitsCount: 16,
      elevator: true,
      heating: 'centralizzato',
      yearBuilt: 1990,
      fiscalYearStartMonth: 1,
      lateInterestRate: 3.0,
      balance: 22100.0,
      reserveFund: 12000,
      studioId: studio2.id,
    },
  });

  const building4 = await prisma.building.upsert({
    where: { id: '00000000-0000-0000-0000-000000000204' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000204',
      name: 'Villa Giardini',
      address: 'Via Appia Nuova 200',
      city: 'Roma',
      cap: '00183',
      cf: '97001230581',
      floors: 3,
      unitsCount: 6,
      elevator: false,
      heating: 'autonomo',
      yearBuilt: 2005,
      fiscalYearStartMonth: 1,
      lateInterestRate: 1.5,
      balance: 4800.0,
      reserveFund: 2000,
      studioId: studio2.id,
    },
  });

  // ─── Condomini + Units ─────────────────────────────────────────────────────
  // millesimi per building always sum to 1000

  interface CondominoSeed {
    fn: string;
    ln: string;
    email: string;
    cf: string;
    phone: string;
    dob: string;
    pob: string;
    residenza: string;
    titolo: 'proprietario' | 'comproprietario' | 'nudo_proprietario' | 'usufruttuario' | 'affittuario' | 'comodatario';
    bId: string;
    floor: number;
    unit: string;
    millesimi: number;
    type: 'appartamento' | 'unita_indipendente' | 'ufficio' | 'negozio' | 'magazzino' | 'box_auto' | 'cantina';
    sqm: number;
    foglio: string;
    particella: string;
    subalterno: string;
    catCatastale: string;
    rendita: number;
  }

  const condominoData: CondominoSeed[] = [
    // Building 1 - Aurora (6 units, sum millesimi = 1000)
    {
      fn: 'Marco',
      ln: 'Ferrari',
      email: 'marco.ferrari@email.it',
      cf: 'FRRMRC78A01F205A',
      phone: '+39 340 1001001',
      dob: '1978-01-01',
      pob: 'Milano',
      residenza: 'Via Roma 10, Int. A1, Milano',
      titolo: 'proprietario',
      bId: building1.id,
      floor: 1,
      unit: 'A1',
      millesimi: 200,
      type: 'appartamento',
      sqm: 95,
      foglio: '123',
      particella: '45',
      subalterno: '1',
      catCatastale: 'A/2',
      rendita: 850,
    },
    {
      fn: 'Anna',
      ln: 'Colombo',
      email: 'anna.colombo@email.it',
      cf: 'CLMNNA82B41F205B',
      phone: '+39 340 1001002',
      dob: '1982-02-01',
      pob: 'Milano',
      residenza: 'Via Roma 10, Int. A2, Milano',
      titolo: 'proprietario',
      bId: building1.id,
      floor: 2,
      unit: 'A2',
      millesimi: 185,
      type: 'appartamento',
      sqm: 85,
      foglio: '123',
      particella: '45',
      subalterno: '2',
      catCatastale: 'A/2',
      rendita: 780,
    },
    {
      fn: 'Paolo',
      ln: 'Ricci',
      email: 'paolo.ricci@email.it',
      cf: 'RCCPLA75C15F205C',
      phone: '+39 340 1001003',
      dob: '1975-03-15',
      pob: 'Monza',
      residenza: 'Via Roma 10, Int. A3, Milano',
      titolo: 'proprietario',
      bId: building1.id,
      floor: 3,
      unit: 'A3',
      millesimi: 175,
      type: 'appartamento',
      sqm: 78,
      foglio: '123',
      particella: '45',
      subalterno: '3',
      catCatastale: 'A/3',
      rendita: 720,
    },
    {
      fn: 'Elena',
      ln: 'Moretti',
      email: 'elena.moretti@email.it',
      cf: 'MRTLNE88D45F205D',
      phone: '+39 340 1001004',
      dob: '1988-04-05',
      pob: 'Bergamo',
      residenza: 'Via Roma 10, Int. A4, Milano',
      titolo: 'proprietario',
      bId: building1.id,
      floor: 4,
      unit: 'A4',
      millesimi: 160,
      type: 'appartamento',
      sqm: 70,
      foglio: '123',
      particella: '45',
      subalterno: '4',
      catCatastale: 'A/3',
      rendita: 680,
    },
    {
      fn: 'Roberto',
      ln: 'Conti',
      email: 'roberto.conti@email.it',
      cf: 'CNTRRT70E01F205E',
      phone: '+39 340 1001005',
      dob: '1970-05-01',
      pob: 'Como',
      residenza: 'Via Roma 10, Int. A5, Milano',
      titolo: 'proprietario',
      bId: building1.id,
      floor: 5,
      unit: 'A5',
      millesimi: 210,
      type: 'appartamento',
      sqm: 120,
      foglio: '123',
      particella: '45',
      subalterno: '5',
      catCatastale: 'A/1',
      rendita: 1200,
    },
    {
      fn: 'Silvia',
      ln: 'Mazza',
      email: 'silvia.mazza@email.it',
      cf: 'MZZSLV90F41F205F',
      phone: '+39 340 1001006',
      dob: '1990-06-01',
      pob: 'Varese',
      residenza: 'Via Roma 10, Int. G1, Milano',
      titolo: 'proprietario',
      bId: building1.id,
      floor: 0,
      unit: 'G1',
      millesimi: 70,
      type: 'box_auto',
      sqm: 18,
      foglio: '123',
      particella: '45',
      subalterno: '6',
      catCatastale: 'C/6',
      rendita: 120,
    },
    // Building 2 - Belvedere (4 units, sum millesimi = 1000)
    {
      fn: 'Sara',
      ln: 'Gallo',
      email: 'sara.gallo@email.it',
      cf: 'GLLSRA85G41F205G',
      phone: '+39 340 2002001',
      dob: '1985-07-01',
      pob: 'Torino',
      residenza: 'Corso Italia 45, Int. B1, Milano',
      titolo: 'proprietario',
      bId: building2.id,
      floor: 1,
      unit: 'B1',
      millesimi: 300,
      type: 'appartamento',
      sqm: 100,
      foglio: '200',
      particella: '12',
      subalterno: '1',
      catCatastale: 'A/2',
      rendita: 920,
    },
    {
      fn: 'Luca',
      ln: 'Barbieri',
      email: 'luca.barbieri@email.it',
      cf: 'BRBLCU80H01F205H',
      phone: '+39 340 2002002',
      dob: '1980-08-01',
      pob: 'Brescia',
      residenza: 'Corso Italia 45, Int. B2, Milano',
      titolo: 'proprietario',
      bId: building2.id,
      floor: 2,
      unit: 'B2',
      millesimi: 280,
      type: 'appartamento',
      sqm: 90,
      foglio: '200',
      particella: '12',
      subalterno: '2',
      catCatastale: 'A/2',
      rendita: 860,
    },
    {
      fn: 'Giulia',
      ln: 'Marchetti',
      email: 'giulia.marchetti@email.it',
      cf: 'MRCGLI92I41F205I',
      phone: '+39 340 2002003',
      dob: '1992-09-01',
      pob: 'Pavia',
      residenza: 'Corso Italia 45, Int. B3, Milano',
      titolo: 'proprietario',
      bId: building2.id,
      floor: 3,
      unit: 'B3',
      millesimi: 220,
      type: 'appartamento',
      sqm: 55,
      foglio: '200',
      particella: '12',
      subalterno: '3',
      catCatastale: 'A/3',
      rendita: 480,
    },
    {
      fn: 'Tommaso',
      ln: 'Sala',
      email: 'tommaso.sala@email.it',
      cf: 'SLATMS87L01F205L',
      phone: '+39 340 2002004',
      dob: '1987-07-01',
      pob: 'Lodi',
      residenza: 'Corso Italia 45, Int. B4, Milano',
      titolo: 'proprietario',
      bId: building2.id,
      floor: 4,
      unit: 'B4',
      millesimi: 200,
      type: 'appartamento',
      sqm: 75,
      foglio: '200',
      particella: '12',
      subalterno: '4',
      catCatastale: 'A/3',
      rendita: 640,
    },
    // Building 3 - Imperiale (5 units, sum millesimi = 1000)
    {
      fn: 'Francesco',
      ln: 'Rinaldi',
      email: 'francesco.rinaldi@email.it',
      cf: 'RNLFNC79A01H501A',
      phone: '+39 340 3003001',
      dob: '1979-01-01',
      pob: 'Roma',
      residenza: 'Viale Europa 88, Int. C1, Roma',
      titolo: 'proprietario',
      bId: building3.id,
      floor: 1,
      unit: 'C1',
      millesimi: 250,
      type: 'appartamento',
      sqm: 110,
      foglio: '300',
      particella: '78',
      subalterno: '1',
      catCatastale: 'A/2',
      rendita: 1050,
    },
    {
      fn: 'Chiara',
      ln: 'Fontana',
      email: 'chiara.fontana@email.it',
      cf: 'FNRCHR84B41H501B',
      phone: '+39 340 3003002',
      dob: '1984-02-01',
      pob: 'Roma',
      residenza: 'Viale Europa 88, Int. C2, Roma',
      titolo: 'proprietario',
      bId: building3.id,
      floor: 3,
      unit: 'C2',
      millesimi: 230,
      type: 'appartamento',
      sqm: 95,
      foglio: '300',
      particella: '78',
      subalterno: '2',
      catCatastale: 'A/2',
      rendita: 920,
    },
    {
      fn: 'Davide',
      ln: 'Leone',
      email: 'davide.leone@email.it',
      cf: 'LNEDVD76C15H501C',
      phone: '+39 340 3003003',
      dob: '1976-03-15',
      pob: 'Napoli',
      residenza: 'Viale Europa 88, Int. C3, Roma',
      titolo: 'proprietario',
      bId: building3.id,
      floor: 5,
      unit: 'C3',
      millesimi: 200,
      type: 'negozio',
      sqm: 80,
      foglio: '300',
      particella: '78',
      subalterno: '3',
      catCatastale: 'C/1',
      rendita: 1800,
    },
    {
      fn: 'Martina',
      ln: 'De Luca',
      email: 'martina.deluca@email.it',
      cf: 'DLCMRT91D45H501D',
      phone: '+39 340 3003004',
      dob: '1991-04-05',
      pob: 'Firenze',
      residenza: 'Viale Europa 88, Int. C4, Roma',
      titolo: 'proprietario',
      bId: building3.id,
      floor: 6,
      unit: 'C4',
      millesimi: 190,
      type: 'appartamento',
      sqm: 85,
      foglio: '300',
      particella: '78',
      subalterno: '4',
      catCatastale: 'A/3',
      rendita: 780,
    },
    {
      fn: 'Simone',
      ln: 'Caruso',
      email: 'simone.caruso@email.it',
      cf: 'CRSSMN83E01H501E',
      phone: '+39 340 3003005',
      dob: '1983-05-01',
      pob: 'Palermo',
      residenza: 'Viale Europa 88, Int. C5, Roma',
      titolo: 'proprietario',
      bId: building3.id,
      floor: 7,
      unit: 'C5',
      millesimi: 130,
      type: 'appartamento',
      sqm: 60,
      foglio: '300',
      particella: '78',
      subalterno: '5',
      catCatastale: 'A/3',
      rendita: 520,
    },
    // Building 4 - Villa Giardini (3 units, sum millesimi = 1000)
    {
      fn: 'Valentina',
      ln: 'Costa',
      email: 'valentina.costa@email.it',
      cf: 'CSTVNT86F41H501F',
      phone: '+39 340 4004001',
      dob: '1986-06-01',
      pob: 'Roma',
      residenza: 'Via Appia Nuova 200, Int. D1, Roma',
      titolo: 'proprietario',
      bId: building4.id,
      floor: 1,
      unit: 'D1',
      millesimi: 400,
      type: 'appartamento',
      sqm: 130,
      foglio: '400',
      particella: '90',
      subalterno: '1',
      catCatastale: 'A/2',
      rendita: 1100,
    },
    {
      fn: 'Alessio',
      ln: 'Greco',
      email: 'alessio.greco@email.it',
      cf: 'GRCLSS88G01H501G',
      phone: '+39 340 4004002',
      dob: '1988-07-01',
      pob: 'Bari',
      residenza: 'Via Appia Nuova 200, Int. D2, Roma',
      titolo: 'proprietario',
      bId: building4.id,
      floor: 2,
      unit: 'D2',
      millesimi: 350,
      type: 'appartamento',
      sqm: 100,
      foglio: '400',
      particella: '90',
      subalterno: '2',
      catCatastale: 'A/2',
      rendita: 950,
    },
    {
      fn: 'Federica',
      ln: 'Esposito',
      email: 'federica.esposito@email.it',
      cf: 'SPSFRC93H41H501H',
      phone: '+39 340 4004003',
      dob: '1993-08-01',
      pob: 'Catania',
      residenza: 'Via Appia Nuova 200, Int. D3, Roma',
      titolo: 'proprietario',
      bId: building4.id,
      floor: 3,
      unit: 'D3',
      millesimi: 250,
      type: 'appartamento',
      sqm: 75,
      foglio: '400',
      particella: '90',
      subalterno: '3',
      catCatastale: 'A/3',
      rendita: 680,
    },
  ];

  // Supplier user (has supplier role)
  const supplierUser = await prisma.user.upsert({
    where: { email: 'giuseppe.neri@idraulicarapida.it' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000105',
      firstName: 'Giuseppe',
      lastName: 'Neri',
      email: 'giuseppe.neri@idraulicarapida.it',
      passwordHash: PWD,
      phone: '+39 340 5005001',
      role: 'supplier',
      studioId: studio1.id,
      isActive: true,
      onboardingCompleted: true,
    },
  });

  const condomini: Array<{ id: string; buildingId: string; millesimi: number; userId: string; unitId: string }> = [];

  for (let i = 0; i < condominoData.length; i++) {
    const c = condominoData[i];
    const userId = `00000000-0000-0000-0000-000000000${(300 + i).toString()}`;
    const condominoId = `00000000-0000-0000-0000-000000000${(400 + i).toString()}`;
    const unitId = `00000000-0000-0000-0000-000000000${(500 + i).toString()}`;

    const user = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: {
        id: userId,
        firstName: c.fn,
        lastName: c.ln,
        email: c.email,
        passwordHash: PWD,
        phone: c.phone,
        codiceFiscale: c.cf,
        role: 'condomino',
        isActive: true,
        onboardingCompleted: true,
      },
    });

    const condomino = await prisma.condomino.upsert({
      where: { userId_buildingId: { userId: user.id, buildingId: c.bId } },
      update: {},
      create: {
        id: condominoId,
        userId: user.id,
        buildingId: c.bId,
        phone: c.phone,
        codiceFiscale: c.cf,
        dateOfBirth: c.dob,
        placeOfBirth: c.pob,
        residenza: c.residenza,
        isActive: true,
      },
    });

    const unit = await prisma.unit.upsert({
      where: { buildingId_number: { buildingId: c.bId, number: c.unit } },
      update: {},
      create: {
        id: unitId,
        buildingId: c.bId,
        floor: c.floor,
        number: c.unit,
        type: c.type,
        sqm: c.sqm,
        millesimi: c.millesimi,
        foglio: c.foglio,
        particella: c.particella,
        subalterno: c.subalterno,
        categoriaCatastale: c.catCatastale,
        renditaCatastale: c.rendita,
      },
    });

    await prisma.unitCondomino.upsert({
      where: { unitId_condominoId: { unitId: unit.id, condominoId: condomino.id } },
      update: {},
      create: { unitId: unit.id, condominoId: condomino.id, titolo: c.titolo },
    });

    condomini.push({ id: condomino.id, buildingId: c.bId, millesimi: c.millesimi, userId: user.id, unitId: unit.id });
  }

  // Cross-studio condomino: Marco Ferrari is also a condomino in Palazzo Imperiale (studio2).
  // Deterministic id so multi-building access can be exercised on fresh environments.
  const marcoUser = await prisma.user.findUniqueOrThrow({ where: { email: 'marco.ferrari@email.it' } });
  await prisma.condomino.upsert({
    where: { userId_buildingId: { userId: marcoUser.id, buildingId: building3.id } },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000480',
      userId: marcoUser.id,
      buildingId: building3.id,
      phone: '+39 340 1001001',
      isActive: true,
    },
  });

  // ─── Suppliers (5) ──────────────────────────────────────────────────────────

  const supplierData: Array<{
    company: string;
    contact: string;
    email: string;
    phone: string;
    piva: string;
    iban: string;
    category: 'idraulica' | 'elettricista' | 'pulizie' | 'ascensori' | 'giardinaggio';
    studioId: string;
    rating: number;
    jobs: number;
    userId?: string;
  }> = [
    {
      company: 'Idraulica Rapida Srl',
      contact: 'Giuseppe Neri',
      email: 'info@idraulicarapida.it',
      phone: '+39 02 5551234',
      piva: '12345678901',
      iban: 'IT60X0542811101000000111111',
      category: 'idraulica',
      studioId: studio1.id,
      rating: 4.5,
      jobs: 18,
      userId: supplierUser.id,
    },
    {
      company: 'Elettrica Moderna SpA',
      contact: 'Andrea Russo',
      email: 'info@elettricamoderna.it',
      phone: '+39 02 5554321',
      piva: '23456789012',
      iban: 'IT60X0542811101000000222222',
      category: 'elettricista' as const,
      studioId: studio1.id,
      rating: 4.0,
      jobs: 12,
    },
    {
      company: 'Pulizie Express Coop',
      contact: 'Maria Gialli',
      email: 'info@pulizieexpress.it',
      phone: '+39 02 5559876',
      piva: '34567890123',
      iban: 'IT60X0542811101000000333333',
      category: 'pulizie' as const,
      studioId: studio1.id,
      rating: 3.5,
      jobs: 24,
    },
    {
      company: 'Ascensori Italia Srl',
      contact: 'Fabio Mazza',
      email: 'info@ascensoriitalia.it',
      phone: '+39 06 5556789',
      piva: '45678901234',
      iban: 'IT60X0542811101000000444444',
      category: 'ascensori' as const,
      studioId: studio2.id,
      rating: 4.2,
      jobs: 8,
    },
    {
      company: 'Verde Giardini Snc',
      contact: 'Laura Poli',
      email: 'info@verdegiardini.it',
      phone: '+39 06 5553456',
      piva: '56789012345',
      iban: 'IT60X0542811101000000555555',
      category: 'giardinaggio' as const,
      studioId: studio2.id,
      rating: 3.8,
      jobs: 15,
    },
  ];

  const suppliers: string[] = [];

  for (let i = 0; i < supplierData.length; i++) {
    const s = supplierData[i];
    const supplierId = `00000000-0000-0000-0000-000000000${(600 + i).toString()}`;
    await prisma.supplier.upsert({
      where: { id: supplierId },
      update: { userId: s.userId ?? null },
      create: {
        id: supplierId,
        company: s.company,
        contact: s.contact,
        email: s.email,
        phone: s.phone,
        piva: s.piva,
        iban: s.iban,
        category: s.category,
        studioId: s.studioId,
        userId: s.userId,
        rating: s.rating,
        jobsCompleted: s.jobs,
      },
    });
    suppliers.push(supplierId);
  }

  // ─── Transactions (30+) ────────────────────────────────────────────────────

  const txData = [
    // Building 1 entrate
    {
      date: '2026-01-15',
      desc: 'Rata Q1 2026 - Ferrari',
      amount: 500,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building1.id,
    },
    {
      date: '2026-01-18',
      desc: 'Rata Q1 2026 - Colombo',
      amount: 462.5,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building1.id,
    },
    {
      date: '2026-01-20',
      desc: 'Rata Q1 2026 - Ricci',
      amount: 437.5,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building1.id,
    },
    {
      date: '2026-01-22',
      desc: 'Rata Q1 2026 - Moretti',
      amount: 400,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building1.id,
    },
    {
      date: '2026-01-25',
      desc: 'Rata Q1 2026 - Conti',
      amount: 525,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building1.id,
    },
    {
      date: '2026-01-26',
      desc: 'Rata Q1 2026 - Mazza',
      amount: 175,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building1.id,
    },
    // Building 1 uscite
    {
      date: '2026-01-10',
      desc: 'Manutenzione caldaia centralizzata',
      amount: 1200,
      type: 'uscita' as const,
      cat: 'intervento',
      source: 'supplier' as const,
      bId: building1.id,
      net: 983.61,
      vat: 22,
      vatAmt: 216.39,
    },
    {
      date: '2026-02-01',
      desc: 'Pulizia scale e androne gennaio',
      amount: 350,
      type: 'uscita' as const,
      cat: 'pulizie',
      source: 'supplier' as const,
      bId: building1.id,
      net: 286.89,
      vat: 22,
      vatAmt: 63.11,
    },
    {
      date: '2026-02-15',
      desc: 'Riparazione ascensore cabina',
      amount: 800,
      type: 'uscita' as const,
      cat: 'intervento',
      source: 'supplier' as const,
      bId: building1.id,
      net: 655.74,
      vat: 22,
      vatAmt: 144.26,
    },
    {
      date: '2026-03-01',
      desc: 'Bolletta acqua condominiale Q1',
      amount: 450,
      type: 'uscita' as const,
      cat: 'utenze',
      source: 'third_party' as const,
      bId: building1.id,
      net: 409.09,
      vat: 10,
      vatAmt: 40.91,
    },
    {
      date: '2026-03-10',
      desc: 'Polizza assicurativa fabbricato 2026',
      amount: 2800,
      type: 'uscita' as const,
      cat: 'assicurazione',
      source: 'third_party' as const,
      bId: building1.id,
    },
    {
      date: '2026-03-15',
      desc: 'Bolletta gas riscaldamento Q1',
      amount: 3200,
      type: 'uscita' as const,
      cat: 'utenze',
      source: 'third_party' as const,
      bId: building1.id,
      net: 2909.09,
      vat: 10,
      vatAmt: 290.91,
    },
    // Building 2
    {
      date: '2026-01-15',
      desc: 'Rata Q1 2026 - Gallo',
      amount: 750,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building2.id,
    },
    {
      date: '2026-01-18',
      desc: 'Rata Q1 2026 - Barbieri',
      amount: 700,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building2.id,
    },
    {
      date: '2026-01-20',
      desc: 'Rata Q1 2026 - Marchetti',
      amount: 550,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building2.id,
    },
    {
      date: '2026-01-21',
      desc: 'Rata Q1 2026 - Sala',
      amount: 500,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building2.id,
    },
    {
      date: '2026-02-05',
      desc: 'Manutenzione giardino condominiale',
      amount: 250,
      type: 'uscita' as const,
      cat: 'giardinaggio',
      source: 'supplier' as const,
      bId: building2.id,
    },
    {
      date: '2026-02-20',
      desc: 'Riparazione impianto idraulico bagno comune',
      amount: 680,
      type: 'uscita' as const,
      cat: 'intervento',
      source: 'supplier' as const,
      bId: building2.id,
    },
    // Building 3
    {
      date: '2026-01-15',
      desc: 'Rata Q1 2026 - Rinaldi',
      amount: 625,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building3.id,
    },
    {
      date: '2026-01-16',
      desc: 'Rata Q1 2026 - Fontana',
      amount: 575,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building3.id,
    },
    {
      date: '2026-01-20',
      desc: 'Rata Q1 2026 - De Luca',
      amount: 475,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building3.id,
    },
    {
      date: '2026-01-22',
      desc: 'Rata Q1 2026 - Caruso',
      amount: 325,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building3.id,
    },
    {
      date: '2026-02-01',
      desc: 'Pulizia parti comuni febbraio',
      amount: 520,
      type: 'uscita' as const,
      cat: 'pulizie',
      source: 'supplier' as const,
      bId: building3.id,
    },
    {
      date: '2026-02-10',
      desc: 'Manutenzione ascensore revisione annuale',
      amount: 1500,
      type: 'uscita' as const,
      cat: 'intervento',
      source: 'supplier' as const,
      bId: building3.id,
    },
    {
      date: '2026-03-01',
      desc: 'Bolletta gas riscaldamento centralizzato',
      amount: 4200,
      type: 'uscita' as const,
      cat: 'utenze',
      source: 'third_party' as const,
      bId: building3.id,
    },
    {
      date: '2026-03-05',
      desc: 'Riparazione portone ingresso automatico',
      amount: 750,
      type: 'uscita' as const,
      cat: 'intervento',
      source: 'supplier' as const,
      bId: building3.id,
    },
    // Building 4
    {
      date: '2026-01-15',
      desc: 'Rata Q1 2026 - Costa',
      amount: 480,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building4.id,
    },
    {
      date: '2026-01-18',
      desc: 'Rata Q1 2026 - Greco',
      amount: 420,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building4.id,
    },
    {
      date: '2026-01-20',
      desc: 'Rata Q1 2026 - Esposito',
      amount: 300,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building4.id,
    },
    {
      date: '2026-02-15',
      desc: 'Giardinaggio mensile febbraio',
      amount: 180,
      type: 'uscita' as const,
      cat: 'giardinaggio',
      source: 'supplier' as const,
      bId: building4.id,
    },
    {
      date: '2026-03-01',
      desc: 'Bolletta luce scale e parti comuni',
      amount: 120,
      type: 'uscita' as const,
      cat: 'utenze',
      source: 'third_party' as const,
      bId: building4.id,
    },
    // Historical
    {
      date: '2025-10-01',
      desc: 'Rata Q4 2025 - Ferrari',
      amount: 500,
      type: 'entrata' as const,
      cat: 'rate',
      source: 'building' as const,
      bId: building1.id,
    },
    {
      date: '2025-10-15',
      desc: 'Intervento idraulico urgente perdita',
      amount: 950,
      type: 'uscita' as const,
      cat: 'intervento',
      source: 'supplier' as const,
      bId: building1.id,
    },
    {
      date: '2025-11-01',
      desc: 'Tinteggiatura vano scale 1-4 piano',
      amount: 2100,
      type: 'uscita' as const,
      cat: 'intervento',
      source: 'supplier' as const,
      bId: building3.id,
    },
    {
      date: '2025-12-01',
      desc: 'Compenso amministratore anno 2025',
      amount: 1800,
      type: 'uscita' as const,
      cat: 'compenso',
      source: 'studio' as const,
      bId: building1.id,
    },
    {
      date: '2025-12-01',
      desc: 'Compenso amministratore anno 2025',
      amount: 1200,
      type: 'uscita' as const,
      cat: 'compenso',
      source: 'studio' as const,
      bId: building2.id,
    },
    {
      date: '2025-12-15',
      desc: 'Contributo straordinario fondo riserva',
      amount: 500,
      type: 'entrata' as const,
      cat: 'straordinario',
      source: 'building' as const,
      bId: building1.id,
    },
  ];

  for (let i = 0; i < txData.length; i++) {
    const t = txData[i] as (typeof txData)[number] & { net?: number; vat?: number; vatAmt?: number };
    const txId = `00000000-0000-0000-0001-${i.toString().padStart(12, '0')}`;
    await prisma.transaction.upsert({
      where: { id: txId },
      update: {},
      create: {
        id: txId,
        date: new Date(t.date),
        description: t.desc,
        amount: t.amount,
        type: t.type,
        category: t.cat,
        source: t.source,
        buildingId: t.bId,
        netAmount: t.net ?? null,
        vatRate: t.vat ?? null,
        vatAmount: t.vatAmt ?? null,
      },
    });
  }

  // ─── Rates (quarterly for all buildings) ───────────────────────────────────

  const quarters: Array<{ q: 'Q1' | 'Q2' | 'Q3' | 'Q4'; dueMonth: number }> = [
    { q: 'Q1', dueMonth: 1 },
    { q: 'Q2', dueMonth: 4 },
    { q: 'Q3', dueMonth: 7 },
    { q: 'Q4', dueMonth: 10 },
  ];

  let rateIdx = 0;
  const annualBudgets: Record<string, number> = {
    [building1.id]: 30000,
    [building2.id]: 10000,
    [building3.id]: 25000,
    [building4.id]: 12000,
  };

  for (const cond of condomini) {
    const annualBudget = annualBudgets[cond.buildingId] ?? 10000;
    for (const qtr of quarters) {
      const rateId = `00000000-0000-0000-0002-${rateIdx.toString().padStart(12, '0')}`;
      const amount = ((cond.millesimi / 1000) * annualBudget) / 4;
      const isPaid = qtr.q === 'Q1';
      const isDueSoon = qtr.q === 'Q2';
      await prisma.rate.upsert({
        where: { unitId_year_quarter: { unitId: cond.unitId, year: 2026, quarter: qtr.q } },
        update: {},
        create: {
          id: rateId,
          unitId: cond.unitId,
          buildingId: cond.buildingId,
          year: 2026,
          quarter: qtr.q,
          amount,
          paidAmount: isPaid ? amount : 0,
          dueDate: new Date(2026, qtr.dueMonth - 1, 15),
          status: isPaid ? 'paid' : isDueSoon ? 'due_soon' : 'unpaid',
          paidDate: isPaid ? new Date(2026, qtr.dueMonth - 1, 18) : null,
        },
      });
      rateIdx++;
    }
  }

  // ─── Balance Sheets (3) ────────────────────────────────────────────────────

  const bsData = [
    {
      bId: building1.id,
      year: 2025,
      type: 'consuntivo' as const,
      total: 28500,
      lines: [
        { cat: 'Riscaldamento', amount: 8500 },
        { cat: 'Pulizie', amount: 4200 },
        { cat: 'Ascensore', amount: 3800 },
        { cat: 'Assicurazione', amount: 2800 },
        { cat: 'Utenze', amount: 5400 },
        { cat: 'Compenso amministratore', amount: 1800 },
        { cat: 'Manutenzione straordinaria', amount: 2000 },
      ],
    },
    {
      bId: building1.id,
      year: 2026,
      type: 'preventivo' as const,
      total: 30000,
      lines: [
        { cat: 'Riscaldamento', amount: 9000 },
        { cat: 'Pulizie', amount: 4500 },
        { cat: 'Ascensore', amount: 4000 },
        { cat: 'Assicurazione', amount: 2800 },
        { cat: 'Utenze', amount: 5700 },
        { cat: 'Compenso amministratore', amount: 2000 },
        { cat: 'Fondo riserva', amount: 2000 },
      ],
    },
    {
      bId: building3.id,
      year: 2025,
      type: 'consuntivo' as const,
      total: 42000,
      lines: [
        { cat: 'Riscaldamento', amount: 12000 },
        { cat: 'Pulizie', amount: 6240 },
        { cat: 'Ascensore', amount: 5800 },
        { cat: 'Assicurazione', amount: 4500 },
        { cat: 'Utenze', amount: 7200 },
        { cat: 'Compenso amministratore', amount: 2400 },
        { cat: 'Manutenzione straordinaria', amount: 3860 },
      ],
    },
    {
      bId: building3.id,
      year: 2026,
      type: 'preventivo' as const,
      total: 45000,
      lines: [
        { cat: 'Riscaldamento', amount: 13000 },
        { cat: 'Pulizie', amount: 6500 },
        { cat: 'Ascensore', amount: 6000 },
        { cat: 'Assicurazione', amount: 4800 },
        { cat: 'Utenze', amount: 7700 },
        { cat: 'Compenso amministratore', amount: 2500 },
        { cat: 'Fondo riserva', amount: 4500 },
      ],
    },
    {
      bId: building3.id,
      year: 2026,
      type: 'consuntivo' as const,
      total: 43200,
      lines: [
        { cat: 'Riscaldamento', amount: 12500 },
        { cat: 'Pulizie', amount: 6100 },
        { cat: 'Ascensore', amount: 5900 },
        { cat: 'Assicurazione', amount: 4800 },
        { cat: 'Utenze', amount: 7400 },
        { cat: 'Compenso amministratore', amount: 2500 },
        { cat: 'Fondo riserva', amount: 4000 },
      ],
    },
    {
      bId: building4.id,
      year: 2026,
      type: 'preventivo' as const,
      total: 12000,
      lines: [
        { cat: 'Pulizie', amount: 2400 },
        { cat: 'Utenze', amount: 3600 },
        { cat: 'Assicurazione', amount: 2000 },
        { cat: 'Giardinaggio', amount: 1800 },
        { cat: 'Compenso amministratore', amount: 1200 },
        { cat: 'Fondo riserva', amount: 1000 },
      ],
    },
    {
      bId: building4.id,
      year: 2026,
      type: 'consuntivo' as const,
      total: 11500,
      lines: [
        { cat: 'Pulizie', amount: 2300 },
        { cat: 'Utenze', amount: 3400 },
        { cat: 'Assicurazione', amount: 2000 },
        { cat: 'Giardinaggio', amount: 1700 },
        { cat: 'Compenso amministratore', amount: 1200 },
        { cat: 'Fondo riserva', amount: 900 },
      ],
    },
  ];

  for (let i = 0; i < bsData.length; i++) {
    const bs = bsData[i];
    const bsId = `00000000-0000-0000-0003-${i.toString().padStart(12, '0')}`;
    await prisma.balanceSheet.upsert({
      where: { buildingId_year_type: { buildingId: bs.bId, year: bs.year, type: bs.type } },
      update: {},
      create: {
        id: bsId,
        buildingId: bs.bId,
        year: bs.year,
        type: bs.type,
        total: bs.total,
        uploadedBy: admin1.id,
        lines: { create: bs.lines.map((l) => ({ category: l.cat, amount: l.amount })) },
      },
    });
  }

  // ─── Documents (40+) ───────────────────────────────────────────────────────

  const buildingsByStudio: Record<string, string> = {
    [building1.id]: studio1.id,
    [building2.id]: studio1.id,
    [building3.id]: studio2.id,
    [building4.id]: studio2.id,
  };

  const docData: {
    name: string;
    cat:
      | 'regolamento'
      | 'bilancio'
      | 'verbale'
      | 'contratto'
      | 'certificazione'
      | 'assicurazione'
      | 'estratto_conto'
      | 'convocazione'
      | 'nomina'
      | 'altro';
    bId: string;
  }[] = [
    { name: 'Regolamento condominiale Aurora', cat: 'regolamento', bId: building1.id },
    { name: 'Tabelle millesimali Aurora', cat: 'regolamento', bId: building1.id },
    { name: 'Bilancio consuntivo 2024 Aurora', cat: 'bilancio', bId: building1.id },
    { name: 'Bilancio consuntivo 2025 Aurora', cat: 'bilancio', bId: building1.id },
    { name: 'Bilancio preventivo 2026 Aurora', cat: 'bilancio', bId: building1.id },
    { name: 'Verbale assemblea ordinaria 2024 Aurora', cat: 'verbale', bId: building1.id },
    { name: 'Verbale assemblea ordinaria 2025 Aurora', cat: 'verbale', bId: building1.id },
    { name: 'Verbale assemblea straordinaria 2025 Aurora', cat: 'verbale', bId: building1.id },
    { name: 'Contratto pulizie 2026 Aurora', cat: 'contratto', bId: building1.id },
    { name: 'Contratto manutenzione ascensore Aurora', cat: 'contratto', bId: building1.id },
    { name: 'Certificazione impianto elettrico Aurora', cat: 'certificazione', bId: building1.id },
    { name: 'Certificazione antincendio Aurora', cat: 'certificazione', bId: building1.id },
    { name: 'Polizza assicurativa fabbricato Aurora', cat: 'assicurazione', bId: building1.id },
    { name: 'Estratto conto Q4 2025 Aurora', cat: 'estratto_conto', bId: building1.id },
    { name: 'Convocazione assemblea aprile 2026 Aurora', cat: 'convocazione', bId: building1.id },
    { name: 'Nomina amministratore Mario Rossi 2024 Aurora', cat: 'nomina', bId: building1.id },
    { name: 'Regolamento condominiale Belvedere', cat: 'regolamento', bId: building2.id },
    { name: 'Bilancio consuntivo 2025 Belvedere', cat: 'bilancio', bId: building2.id },
    { name: 'Bilancio preventivo 2026 Belvedere', cat: 'bilancio', bId: building2.id },
    { name: 'Verbale assemblea ordinaria 2025 Belvedere', cat: 'verbale', bId: building2.id },
    { name: 'Estratto conto Q1 2026 Belvedere', cat: 'estratto_conto', bId: building2.id },
    { name: 'Polizza assicurativa Belvedere', cat: 'assicurazione', bId: building2.id },
    { name: 'Nomina amministratore Mario Rossi 2024 Belvedere', cat: 'nomina', bId: building2.id },
    { name: 'Regolamento condominiale Imperiale', cat: 'regolamento', bId: building3.id },
    { name: 'Tabelle millesimali Imperiale', cat: 'regolamento', bId: building3.id },
    { name: 'Bilancio consuntivo 2024 Imperiale', cat: 'bilancio', bId: building3.id },
    { name: 'Bilancio consuntivo 2025 Imperiale', cat: 'bilancio', bId: building3.id },
    { name: 'Bilancio preventivo 2026 Imperiale', cat: 'bilancio', bId: building3.id },
    { name: 'Verbale assemblea ordinaria 2024 Imperiale', cat: 'verbale', bId: building3.id },
    { name: 'Verbale assemblea ordinaria 2025 Imperiale', cat: 'verbale', bId: building3.id },
    { name: 'Convocazione assemblea marzo 2026 Imperiale', cat: 'convocazione', bId: building3.id },
    { name: 'Contratto pulizie Imperiale', cat: 'contratto', bId: building3.id },
    { name: 'Contratto manutenzione caldaia Imperiale', cat: 'contratto', bId: building3.id },
    { name: 'Certificazione antincendio Imperiale', cat: 'certificazione', bId: building3.id },
    { name: 'Polizza assicurativa Imperiale', cat: 'assicurazione', bId: building3.id },
    { name: 'Estratto conto Q4 2025 Imperiale', cat: 'estratto_conto', bId: building3.id },
    { name: 'Nomina amministratore Giovanni Bianchi 2023 Imperiale', cat: 'nomina', bId: building3.id },
    { name: 'Regolamento condominiale Giardini', cat: 'regolamento', bId: building4.id },
    { name: 'Bilancio consuntivo 2025 Giardini', cat: 'bilancio', bId: building4.id },
    { name: 'Verbale assemblea ordinaria 2025 Giardini', cat: 'verbale', bId: building4.id },
    { name: 'Polizza assicurativa Giardini', cat: 'assicurazione', bId: building4.id },
    { name: 'Nomina amministratore Giovanni Bianchi 2025 Giardini', cat: 'nomina', bId: building4.id },
  ];

  for (let i = 0; i < docData.length; i++) {
    const d = docData[i];
    if (!d) continue;
    const docId = `00000000-0000-0000-0004-${i.toString().padStart(12, '0')}`;
    const studioId = buildingsByStudio[d.bId];
    if (!studioId) continue;
    const s3Key = `${studioId}/${docId}`;
    const pdf = await generatePdf(
      d.name,
      `Documento di esempio per la categoria "${d.cat}".\nGenerato dal seed CivicoZero.`,
    );
    await uploadEncryptedDocument(s3Key, pdf);
    await prisma.document.upsert({
      where: { id: docId },
      update: {},
      create: {
        id: docId,
        name: d.name,
        category: d.cat,
        type: 'application/pdf',
        size: pdf.length,
        s3Key,
        buildingId: d.bId,
        uploadedById: admin1.id,
        notes: `Caricato durante seed iniziale - categoria ${d.cat}`,
        tags: [d.cat, '2026'],
      },
    });
  }

  // ─── Tickets (20+) ────────────────────────────────────────────────────────

  type TicketCat = 'intervento' | 'disturbo' | 'strutturale' | 'documenti';
  type TicketStatus = 'aperto' | 'in_lavorazione' | 'risolto' | 'completato';
  type TicketPrio = 'alta' | 'media' | 'bassa';

  const ticketData: {
    title: string;
    desc: string;
    cat: TicketCat;
    status: TicketStatus;
    prio: TicketPrio;
    bId: string;
    condIdx: number;
  }[] = [
    {
      title: 'Perdita acqua dal soffitto',
      desc: 'Macchia di umidita sul soffitto del bagno, sembra provenire dal piano superiore',
      cat: 'intervento',
      status: 'aperto',
      prio: 'alta',
      bId: building1.id,
      condIdx: 0,
    },
    {
      title: 'Rumore eccessivo notturno',
      desc: 'Il vicino del piano superiore fa rumore fino a tarda notte',
      cat: 'disturbo',
      status: 'in_lavorazione',
      prio: 'media',
      bId: building1.id,
      condIdx: 1,
    },
    {
      title: 'Crepa nel muro esterno facciata',
      desc: 'Crepa visibile sulla facciata esterna lato cortile, circa 2 metri',
      cat: 'strutturale',
      status: 'aperto',
      prio: 'alta',
      bId: building1.id,
      condIdx: 2,
    },
    {
      title: 'Richiesta copia regolamento aggiornato',
      desc: 'Vorrei ricevere copia aggiornata del regolamento condominiale',
      cat: 'documenti',
      status: 'risolto',
      prio: 'bassa',
      bId: building1.id,
      condIdx: 3,
    },
    {
      title: 'Ascensore bloccato al terzo piano',
      desc: 'Ascensore fermo, non risponde ai comandi, display spento',
      cat: 'intervento',
      status: 'completato',
      prio: 'alta',
      bId: building3.id,
      condIdx: 10,
    },
    {
      title: 'Illuminazione scale piano 2 rotta',
      desc: 'Lampada al neon non funziona da una settimana',
      cat: 'intervento',
      status: 'in_lavorazione',
      prio: 'bassa',
      bId: building3.id,
      condIdx: 11,
    },
    {
      title: 'Infiltrazione acqua nel garage',
      desc: 'Pavimento bagnato dopo ogni pioggia nel box auto',
      cat: 'strutturale',
      status: 'aperto',
      prio: 'media',
      bId: building2.id,
      condIdx: 6,
    },
    {
      title: 'Citofono non funzionante int. D1',
      desc: 'Il citofono del mio appartamento non squilla',
      cat: 'intervento',
      status: 'aperto',
      prio: 'media',
      bId: building4.id,
      condIdx: 15,
    },
    {
      title: 'Cancello automatico bloccato',
      desc: 'Il cancello carraio non risponde al telecomando da due giorni',
      cat: 'intervento',
      status: 'in_lavorazione',
      prio: 'alta',
      bId: building1.id,
      condIdx: 4,
    },
    {
      title: 'Cestino raccolta differenziata mancante',
      desc: 'Il bidone della carta e stato rimosso e non sostituito',
      cat: 'documenti',
      status: 'aperto',
      prio: 'bassa',
      bId: building1.id,
      condIdx: 5,
    },
    {
      title: 'Animali domestici sulle scale',
      desc: 'Cani lasciati liberi sulle scale comuni senza guinzaglio',
      cat: 'disturbo',
      status: 'in_lavorazione',
      prio: 'media',
      bId: building2.id,
      condIdx: 7,
    },
    {
      title: 'Tubatura riscaldamento rumorosa',
      desc: 'Rumore costante dalle tubature del riscaldamento durante la notte',
      cat: 'intervento',
      status: 'aperto',
      prio: 'media',
      bId: building1.id,
      condIdx: 0,
    },
    {
      title: 'Vetro finestra scala rotto',
      desc: 'Vetro della finestra del pianerottolo terzo piano rotto',
      cat: 'strutturale',
      status: 'risolto',
      prio: 'media',
      bId: building3.id,
      condIdx: 12,
    },
    {
      title: 'Buca nel parcheggio',
      desc: 'Grande buca nel parcheggio comune lato ingresso',
      cat: 'strutturale',
      status: 'aperto',
      prio: 'alta',
      bId: building3.id,
      condIdx: 13,
    },
    {
      title: 'Fumo da appartamento vicino',
      desc: 'Forte odore di fumo proveniente dall apartamento accanto',
      cat: 'disturbo',
      status: 'in_lavorazione',
      prio: 'alta',
      bId: building3.id,
      condIdx: 14,
    },
    {
      title: 'Richiesta verbale assemblea 2024',
      desc: 'Vorrei ricevere copia del verbale dell assemblea ordinaria 2024',
      cat: 'documenti',
      status: 'completato',
      prio: 'bassa',
      bId: building1.id,
      condIdx: 1,
    },
    {
      title: 'Allarme antincendio difettoso',
      desc: 'L allarme antincendio del mio piano si attiva senza motivo',
      cat: 'intervento',
      status: 'aperto',
      prio: 'alta',
      bId: building3.id,
      condIdx: 11,
    },
    {
      title: 'Marciapiede danneggiato ingresso',
      desc: 'Marciapiede di ingresso al condominio sollevato e pericoloso',
      cat: 'strutturale',
      status: 'in_lavorazione',
      prio: 'alta',
      bId: building2.id,
      condIdx: 8,
    },
    {
      title: 'Schiamazzi cortile interno',
      desc: 'Bambini che giocano fino a tardi nel cortile interno',
      cat: 'disturbo',
      status: 'risolto',
      prio: 'bassa',
      bId: building4.id,
      condIdx: 16,
    },
    {
      title: 'Rubinetti comuni guasti',
      desc: 'I rubinetti di servizio nel cortile non funzionano piu',
      cat: 'intervento',
      status: 'aperto',
      prio: 'media',
      bId: building1.id,
      condIdx: 2,
    },
    {
      title: 'Targhetta porta condominiale',
      desc: 'Vorrei aggiornare la targhetta del mio interno con il nuovo nome',
      cat: 'documenti',
      status: 'in_lavorazione',
      prio: 'bassa',
      bId: building2.id,
      condIdx: 9,
    },
    {
      title: 'Pavimento ingresso scivoloso',
      desc: 'Il pavimento dell ingresso e diventato scivoloso quando piove',
      cat: 'strutturale',
      status: 'aperto',
      prio: 'media',
      bId: building4.id,
      condIdx: 17,
    },
  ];

  const ticketIds: string[] = [];
  for (let i = 0; i < ticketData.length; i++) {
    const t = ticketData[i];
    if (!t) continue;
    const ticketId = `00000000-0000-0000-0005-${i.toString().padStart(12, '0')}`;
    ticketIds.push(ticketId);
    await prisma.ticket.upsert({
      where: { id: ticketId },
      update: {},
      create: {
        id: ticketId,
        title: t.title,
        description: t.desc,
        category: t.cat,
        status: t.status,
        priority: t.prio,
        buildingId: t.bId,
        condominoId: condomini[t.condIdx]!.id,
        assignedToId: t.status !== 'aperto' ? admin1.id : null,
      },
    });
  }

  // ─── Ticket Messages (40+, 1-3 per ticket) ────────────────────────────────

  const messageTemplates = [
    'Grazie per la segnalazione, valutiamo subito la situazione.',
    'Abbiamo contattato il fornitore, attendiamo conferma del sopralluogo.',
    'Intervento programmato per la prossima settimana.',
    'Confermo che il problema persiste, sono passati alcuni giorni.',
    'Ho effettuato il sopralluogo, procediamo con la riparazione.',
    'Lavori completati, rimane in monitoraggio.',
  ];

  let msgCounter = 0;
  for (let i = 0; i < ticketData.length; i++) {
    const t = ticketData[i];
    const tId = ticketIds[i];
    if (!t || !tId) continue;
    const numMessages = (i % 3) + 1;
    for (let j = 0; j < numMessages; j++) {
      const messageId = `00000000-0000-0000-0055-${msgCounter.toString().padStart(12, '0')}`;
      msgCounter++;
      const isAdmin = j % 2 === 0;
      const senderId = isAdmin ? admin1.id : condomini[t.condIdx]!.userId;
      await prisma.ticketMessage.upsert({
        where: { id: messageId },
        update: {},
        create: {
          id: messageId,
          ticketId: tId,
          senderId,
          body: messageTemplates[(i + j) % messageTemplates.length]!,
        },
      });
    }
  }

  // ─── Maintenances (15+) ────────────────────────────────────────────────────

  type MaintCat = 'idraulica' | 'elettrica' | 'edilizia' | 'pulizie' | 'ascensore' | 'giardinaggio' | 'altro';
  type MaintStatus = 'in_attesa' | 'programmata' | 'in_corso' | 'completato';
  type MaintPrio = 'alta' | 'media' | 'bassa';

  const maintData: {
    title: string;
    cat: MaintCat;
    status: MaintStatus;
    prio: MaintPrio;
    cost: number;
    bId: string;
    sIdx: number;
  }[] = [
    {
      title: 'Revisione caldaia annuale',
      cat: 'idraulica',
      status: 'completato',
      prio: 'alta',
      cost: 1200,
      bId: building1.id,
      sIdx: 0,
    },
    {
      title: 'Riparazione cabina ascensore',
      cat: 'ascensore',
      status: 'in_corso',
      prio: 'alta',
      cost: 800,
      bId: building1.id,
      sIdx: 3,
    },
    {
      title: 'Pulizia straordinaria cortile interno',
      cat: 'pulizie',
      status: 'programmata',
      prio: 'bassa',
      cost: 350,
      bId: building2.id,
      sIdx: 2,
    },
    {
      title: 'Potatura alberi e siepi giardino',
      cat: 'giardinaggio',
      status: 'programmata',
      prio: 'media',
      cost: 480,
      bId: building4.id,
      sIdx: 4,
    },
    {
      title: 'Rifacimento impianto elettrico scale',
      cat: 'elettrica',
      status: 'in_attesa',
      prio: 'media',
      cost: 3500,
      bId: building3.id,
      sIdx: 1,
    },
    {
      title: 'Impermeabilizzazione terrazzo condominiale',
      cat: 'edilizia',
      status: 'in_attesa',
      prio: 'alta',
      cost: 8500,
      bId: building3.id,
      sIdx: 1,
    },
    {
      title: 'Sostituzione lampade led scale',
      cat: 'elettrica',
      status: 'completato',
      prio: 'bassa',
      cost: 280,
      bId: building1.id,
      sIdx: 1,
    },
    {
      title: 'Tinteggiatura facciata interna',
      cat: 'edilizia',
      status: 'completato',
      prio: 'media',
      cost: 4200,
      bId: building2.id,
      sIdx: 1,
    },
    {
      title: 'Pulizia grondaie e pluviali',
      cat: 'pulizie',
      status: 'completato',
      prio: 'media',
      cost: 650,
      bId: building1.id,
      sIdx: 2,
    },
    {
      title: 'Manutenzione cancello automatico',
      cat: 'altro',
      status: 'in_corso',
      prio: 'media',
      cost: 420,
      bId: building3.id,
      sIdx: 1,
    },
    {
      title: 'Riparazione tubature bagno comune',
      cat: 'idraulica',
      status: 'completato',
      prio: 'alta',
      cost: 950,
      bId: building3.id,
      sIdx: 0,
    },
    {
      title: 'Sostituzione vetri scale',
      cat: 'edilizia',
      status: 'completato',
      prio: 'media',
      cost: 380,
      bId: building1.id,
      sIdx: 1,
    },
    {
      title: 'Pulizia primaverile parti comuni',
      cat: 'pulizie',
      status: 'programmata',
      prio: 'bassa',
      cost: 290,
      bId: building4.id,
      sIdx: 2,
    },
    {
      title: 'Verifica antincendio annuale',
      cat: 'altro',
      status: 'in_attesa',
      prio: 'alta',
      cost: 550,
      bId: building3.id,
      sIdx: 1,
    },
    {
      title: 'Riparazione campanelli interfono',
      cat: 'elettrica',
      status: 'in_corso',
      prio: 'media',
      cost: 320,
      bId: building2.id,
      sIdx: 1,
    },
    {
      title: 'Manutenzione ordinaria ascensore',
      cat: 'ascensore',
      status: 'completato',
      prio: 'media',
      cost: 700,
      bId: building3.id,
      sIdx: 3,
    },
    {
      title: 'Sistemazione vialetto giardino',
      cat: 'giardinaggio',
      status: 'completato',
      prio: 'bassa',
      cost: 380,
      bId: building4.id,
      sIdx: 4,
    },
  ];

  for (let i = 0; i < maintData.length; i++) {
    const m = maintData[i];
    const maintId = `00000000-0000-0000-0006-${i.toString().padStart(12, '0')}`;
    await prisma.maintenance.upsert({
      where: { id: maintId },
      update: {},
      create: {
        id: maintId,
        title: m.title,
        category: m.cat,
        status: m.status,
        priority: m.prio,
        cost: m.cost,
        buildingId: m.bId,
        supplierId: suppliers[m.sIdx],
        scheduledDate: new Date(2026, 3, 15 + i),
        completedDate: m.status === 'completato' ? new Date(2026, 0, 20) : null,
      },
    });
  }

  // ─── Assemblies (10+) ──────────────────────────────────────────────────────

  type AssType = 'ordinaria' | 'straordinaria';
  type AssStatus = 'bozza' | 'convocata' | 'in_corso' | 'conclusa';

  const assemblyData: {
    title: string;
    type: AssType;
    status: AssStatus;
    date: string;
    time: string;
    loc: string;
    bId: string;
  }[] = [
    {
      title: 'Assemblea ordinaria 2026 Aurora',
      type: 'ordinaria',
      status: 'convocata',
      date: '2026-04-15',
      time: '18:00',
      loc: 'Sala condominiale, Via Roma 10',
      bId: building1.id,
    },
    {
      title: 'Assemblea straordinaria rifacimento facciata Imperiale',
      type: 'straordinaria',
      status: 'bozza',
      date: '2026-05-10',
      time: '17:30',
      loc: 'Sala riunioni piano terra',
      bId: building3.id,
    },
    {
      title: 'Assemblea ordinaria approvazione bilancio 2025 Belvedere',
      type: 'ordinaria',
      status: 'conclusa',
      date: '2025-12-10',
      time: '18:00',
      loc: 'Bar sotto casa, Corso Italia',
      bId: building2.id,
    },
    {
      title: 'Assemblea ordinaria 2025 Aurora',
      type: 'ordinaria',
      status: 'conclusa',
      date: '2025-04-12',
      time: '18:00',
      loc: 'Sala condominiale, Via Roma 10',
      bId: building1.id,
    },
    {
      title: 'Assemblea ordinaria 2024 Aurora',
      type: 'ordinaria',
      status: 'conclusa',
      date: '2024-04-20',
      time: '18:30',
      loc: 'Sala condominiale, Via Roma 10',
      bId: building1.id,
    },
    {
      title: 'Assemblea ordinaria 2025 Imperiale',
      type: 'ordinaria',
      status: 'conclusa',
      date: '2025-04-18',
      time: '17:00',
      loc: 'Sala riunioni piano terra',
      bId: building3.id,
    },
    {
      title: 'Assemblea straordinaria sostituzione caldaia Aurora',
      type: 'straordinaria',
      status: 'conclusa',
      date: '2025-09-15',
      time: '19:00',
      loc: 'Sala condominiale, Via Roma 10',
      bId: building1.id,
    },
    {
      title: 'Assemblea ordinaria 2026 Imperiale',
      type: 'ordinaria',
      status: 'convocata',
      date: '2026-04-22',
      time: '17:30',
      loc: 'Sala riunioni piano terra',
      bId: building3.id,
    },
    {
      title: 'Assemblea ordinaria 2026 Giardini',
      type: 'ordinaria',
      status: 'bozza',
      date: '2026-05-05',
      time: '18:00',
      loc: 'Giardino comune',
      bId: building4.id,
    },
    {
      title: 'Assemblea straordinaria nuova nomina amministratore Belvedere',
      type: 'straordinaria',
      status: 'conclusa',
      date: '2024-11-10',
      time: '18:00',
      loc: 'Bar sotto casa, Corso Italia',
      bId: building2.id,
    },
    {
      title: 'Assemblea ordinaria approvazione bilancio 2024 Imperiale',
      type: 'ordinaria',
      status: 'conclusa',
      date: '2024-12-15',
      time: '18:00',
      loc: 'Sala riunioni piano terra',
      bId: building3.id,
    },
  ];

  const assemblyIds: string[] = [];
  for (let i = 0; i < assemblyData.length; i++) {
    const a = assemblyData[i];
    if (!a) continue;
    const aId = `00000000-0000-0000-0007-${i.toString().padStart(12, '0')}`;
    assemblyIds.push(aId);
    await prisma.assembly.upsert({
      where: { id: aId },
      update: {},
      create: {
        id: aId,
        title: a.title,
        type: a.type,
        status: a.status,
        date: new Date(a.date),
        time: a.time,
        location: a.loc,
        buildingId: a.bId,
        totalMillesimi: 1000,
        presentMillesimi: a.status === 'conclusa' ? 720 : 0,
        quorumRequired: 500,
        quorumReached: a.status === 'conclusa',
      },
    });
  }

  // ─── Assembly Agenda Items (30+) ───────────────────────────────────────────

  const agendaTemplates = [
    'Approvazione bilancio consuntivo',
    'Approvazione bilancio preventivo',
    'Nomina amministratore',
    'Comunicazioni amministratore',
    'Varie ed eventuali',
    'Discussione lavori straordinari',
    'Approvazione preventivi fornitori',
    'Aggiornamento regolamento condominiale',
  ];

  let agendaCounter = 0;
  for (let i = 0; i < assemblyData.length; i++) {
    const aId = assemblyIds[i];
    if (!aId) continue;
    const numItems = 3 + (i % 3);
    for (let j = 0; j < numItems; j++) {
      const agendaId = `00000000-0000-0000-0070-${agendaCounter.toString().padStart(12, '0')}`;
      agendaCounter++;
      await prisma.assemblyAgendaItem.upsert({
        where: { id: agendaId },
        update: {},
        create: {
          id: agendaId,
          assemblyId: aId,
          title: agendaTemplates[(j + i) % agendaTemplates.length]!,
          description: `Punto ${String(j + 1)} odg.`,
          order: j + 1,
        },
      });
    }
  }

  // ─── Assembly Participants (50+) ───────────────────────────────────────────

  let participantCounter = 0;
  for (let i = 0; i < assemblyData.length; i++) {
    const a = assemblyData[i];
    const aId = assemblyIds[i];
    if (!a || !aId) continue;
    const buildingCondomini = condomini.filter((c) => c.buildingId === a.bId);
    for (let j = 0; j < buildingCondomini.length; j++) {
      const cond = buildingCondomini[j];
      if (!cond) continue;
      const partId = `00000000-0000-0000-0071-${participantCounter.toString().padStart(12, '0')}`;
      participantCounter++;
      const isPresent = a.status === 'conclusa' && j % 3 !== 0;
      await prisma.assemblyParticipant.upsert({
        where: { assemblyId_condominoId: { assemblyId: aId, condominoId: cond.id } },
        update: {},
        create: {
          id: partId,
          assemblyId: aId,
          condominoId: cond.id,
          millesimi: cond.millesimi,
          present: isPresent,
          rsvpStatus: isPresent ? 'confirmed' : a.status === 'convocata' ? 'no_response' : 'declined',
        },
      });
    }
  }

  // ─── Assembly Resolutions (15+) ────────────────────────────────────────────

  let resolutionCounter = 0;
  for (let i = 0; i < assemblyData.length; i++) {
    const a = assemblyData[i];
    const aId = assemblyIds[i];
    if (!a || !aId) continue;
    if (a.status !== 'conclusa') continue;
    const numResolutions = 2 + (i % 2);
    for (let j = 0; j < numResolutions; j++) {
      const resId = `00000000-0000-0000-0072-${resolutionCounter.toString().padStart(12, '0')}`;
      resolutionCounter++;
      const approved = j !== 1;
      await prisma.assemblyResolution.upsert({
        where: { id: resId },
        update: {},
        create: {
          id: resId,
          assemblyId: aId,
          title: `Delibera ${String(j + 1)}: ${agendaTemplates[(j + i) % agendaTemplates.length]!}`,
          description: 'Approvata a maggioranza dei millesimi presenti.',
          majorityType: 'maggioranza_semplice',
          approved,
          votesFor: approved ? 720 : 280,
          votesAgainst: approved ? 0 : 440,
        },
      });
    }
  }

  // ─── Communications (15+) ──────────────────────────────────────────────────

  type CommStatus = 'draft' | 'approved' | 'queued' | 'sent' | 'cancelled';

  const commData: { subject: string; body: string; status: CommStatus; bId: string }[] = [
    {
      subject: 'Avviso lavori caldaia centralizzata',
      body: '<p>Si comunica che il giorno 20 gennaio verranno effettuati lavori di manutenzione alla caldaia centralizzata.</p>',
      status: 'sent',
      bId: building1.id,
    },
    {
      subject: 'Convocazione assemblea ordinaria 2026',
      body: '<p>Si convoca assemblea ordinaria per il 15 aprile 2026 alle 18:00 presso la sala condominiale.</p>',
      status: 'queued',
      bId: building1.id,
    },
    {
      subject: 'Promemoria scadenza rate Q2 2026',
      body: '<p>Si ricorda che la scadenza per il pagamento delle rate Q2 2026 e fissata al 15 aprile.</p>',
      status: 'draft',
      bId: building3.id,
    },
    {
      subject: 'Regolamento uso spazi comuni',
      body: '<p>Si ricorda a tutti i condomini il corretto utilizzo degli spazi comuni.</p>',
      status: 'sent',
      bId: building2.id,
    },
    {
      subject: 'Lavori straordinari facciata Imperiale',
      body: '<p>Inizio lavori facciata previsto per maggio 2026, durata stimata 4 settimane.</p>',
      status: 'sent',
      bId: building3.id,
    },
    {
      subject: 'Avviso pulizia annuale parti comuni',
      body: '<p>Pulizia annuale prevista per il 25 marzo. Si prega di liberare le aree comuni.</p>',
      status: 'sent',
      bId: building1.id,
    },
    {
      subject: 'Cambio orari ufficio amministratore',
      body: '<p>Da aprile gli orari di ricevimento dell amministratore saranno modificati. Lunedi e mercoledi 9-13.</p>',
      status: 'sent',
      bId: building1.id,
    },
    {
      subject: 'Verifica antincendio annuale Imperiale',
      body: '<p>Verifica antincendio prevista per il 10 aprile. Necessario accesso alle parti comuni.</p>',
      status: 'queued',
      bId: building3.id,
    },
    {
      subject: 'Approvazione bilancio consuntivo 2025 Belvedere',
      body: '<p>Bilancio consuntivo 2025 approvato in assemblea del 10/12/2025.</p>',
      status: 'sent',
      bId: building2.id,
    },
    {
      subject: 'Aggiornamento contratto pulizie 2026',
      body: '<p>Nuovo contratto pulizie firmato con Pulizie Express. Frequenza bisettimanale.</p>',
      status: 'approved',
      bId: building1.id,
    },
    {
      subject: 'Riparazione cancello carraio',
      body: '<p>Cancello carraio in riparazione, accesso pedonale temporaneamente chiuso il 14/04.</p>',
      status: 'sent',
      bId: building3.id,
    },
    {
      subject: 'Proroga termine pagamento rate',
      body: '<p>Causa errore tipografico, termine pagamento rate prorogato al 30 aprile.</p>',
      status: 'draft',
      bId: building2.id,
    },
    {
      subject: 'Comunicazione cambio amministrazione',
      body: '<p>Si informa che dal 1 maggio cambia il riferimento contabile.</p>',
      status: 'cancelled',
      bId: building4.id,
    },
    {
      subject: 'Rilevazione consumi acqua',
      body: '<p>Rilevazione consumi acqua condominiali prevista entro fine marzo.</p>',
      status: 'sent',
      bId: building1.id,
    },
    {
      subject: 'Sostituzione contatori energia comune',
      body: '<p>Sostituzione contatori energia parti comuni prevista per il 18 aprile.</p>',
      status: 'queued',
      bId: building3.id,
    },
    {
      subject: 'Auguri pasquali e orari festivi',
      body: '<p>Auguri di buona Pasqua. Uffici chiusi dal 18 al 21 aprile.</p>',
      status: 'draft',
      bId: building1.id,
    },
  ];

  const commIds: string[] = [];
  for (let i = 0; i < commData.length; i++) {
    const c = commData[i];
    if (!c) continue;
    const commId = `00000000-0000-0000-0008-${i.toString().padStart(12, '0')}`;
    commIds.push(commId);
    await prisma.communication.upsert({
      where: { id: commId },
      update: {},
      create: {
        id: commId,
        subject: c.subject,
        body: c.body,
        status: c.status,
        buildingId: c.bId,
        sentDate: c.status === 'sent' ? new Date(2026, 0, 18 + i) : null,
      },
    });
  }

  // ─── Communication Recipients (50+) ────────────────────────────────────────

  type RecipientStatus = 'pending' | 'sent' | 'failed';
  let recipientCounter = 0;
  for (let i = 0; i < commData.length; i++) {
    const c = commData[i];
    const commId = commIds[i];
    if (!c || !commId) continue;
    const buildingCondomini = condomini.filter((cond) => cond.buildingId === c.bId);
    for (let j = 0; j < buildingCondomini.length; j++) {
      const cond = buildingCondomini[j];
      if (!cond) continue;
      const recId = `00000000-0000-0000-0080-${recipientCounter.toString().padStart(12, '0')}`;
      recipientCounter++;
      let status: RecipientStatus = 'pending';
      if (c.status === 'sent') {
        status = j % 5 === 0 ? 'failed' : 'sent';
      }
      await prisma.communicationRecipient.upsert({
        where: { communicationId_condominoId: { communicationId: commId, condominoId: cond.id } },
        update: {},
        create: {
          id: recId,
          communicationId: commId,
          condominoId: cond.id,
          status,
        },
      });
    }
  }

  // ─── Notifications (30+) ───────────────────────────────────────────────────

  type NotifType = 'ticket' | 'rate' | 'assembly' | 'document' | 'maintenance' | 'delinquency' | 'payment';
  const notifData: { title: string; body: string; type: NotifType }[] = [
    { title: 'Nuovo ticket aperto', body: 'Marco Ferrari ha aperto: Perdita acqua dal soffitto', type: 'ticket' },
    { title: 'Rata in scadenza', body: 'La rata Q2 2026 del Condominio Aurora scade il 15 aprile', type: 'rate' },
    { title: 'Assemblea convocata', body: 'Assemblea ordinaria 2026 il 15 aprile alle 18:00', type: 'assembly' },
    { title: 'Documento caricato', body: 'Nuovo bilancio preventivo 2026 disponibile per Aurora', type: 'document' },
    {
      title: 'Manutenzione completata',
      body: 'Revisione caldaia annuale completata con successo',
      type: 'maintenance',
    },
    { title: 'Morosita rilevata', body: 'Davide Leone risulta moroso per la rata Q1 2026', type: 'delinquency' },
    { title: 'Pagamento ricevuto', body: 'Marco Ferrari ha pagato la rata Q1 2026 di 500,00 €', type: 'payment' },
    {
      title: 'Ticket aggiornato',
      body: 'Anna Bianchi ha aggiornato il ticket Rumore eccessivo notturno',
      type: 'ticket',
    },
    { title: 'Nuovo verbale assemblea', body: 'Verbale assemblea 2025 caricato per Aurora', type: 'document' },
    { title: 'Promemoria assemblea', body: 'Assemblea straordinaria Imperiale tra 7 giorni', type: 'assembly' },
    { title: 'Manutenzione programmata', body: 'Pulizia grondaie programmata per il 18 aprile', type: 'maintenance' },
    { title: 'Solleciti morosita', body: '2 condomini sollecitati per rate non pagate', type: 'delinquency' },
    { title: 'Bonifico ricevuto', body: 'Bonifico di 850,00 € da Laura Bianchi', type: 'payment' },
    { title: 'Nuovo ticket strutturale', body: 'Crepa muro esterno facciata segnalata', type: 'ticket' },
    { title: 'Rate generate Q2', body: '12 rate generate per il secondo trimestre Aurora', type: 'rate' },
    { title: 'Bilancio approvato', body: 'Bilancio consuntivo 2025 approvato in assemblea', type: 'document' },
    { title: 'Lavori straordinari', body: 'Approvati lavori facciata Imperiale per 8.500,00 €', type: 'assembly' },
    { title: 'Caldaia in revisione', body: 'Inizio revisione caldaia condominiale', type: 'maintenance' },
    { title: 'Nuova morosita', body: 'Marco Caruso non ha pagato la rata Q4 2025', type: 'delinquency' },
    { title: 'Pagamento parziale', body: 'Pagamento parziale di 250,00 € ricevuto', type: 'payment' },
    { title: 'Ticket risolto', body: 'Ticket Richiesta copia regolamento risolto', type: 'ticket' },
    { title: 'Scadenza rate marzo', body: 'Rate marzo 2026 scadono il 31', type: 'rate' },
    { title: 'Convocazione 2026', body: 'Convocazione assemblea 2026 inviata a tutti i condomini', type: 'assembly' },
    { title: 'Polizza assicurativa', body: 'Nuova polizza assicurativa caricata per Belvedere', type: 'document' },
    { title: 'Manutenzione cancello', body: 'Manutenzione cancello automatico in corso', type: 'maintenance' },
    { title: 'Sollecito secondo grado', body: 'Secondo sollecito inviato a Davide Leone', type: 'delinquency' },
    { title: 'Pagamento Q1', body: 'Pagamento Q1 2026 confermato per 8 condomini', type: 'payment' },
    { title: 'Ticket alto priorità', body: 'Nuovo ticket alta priorità: Ascensore bloccato', type: 'ticket' },
    { title: 'Nuove rate generate', body: '24 rate Q2 generate per Imperiale', type: 'rate' },
    { title: 'Verbale firmato', body: 'Verbale assemblea 2025 firmato da presidente e segretario', type: 'document' },
  ];

  const notificationUserIds = [admin1.id, ...condomini.slice(0, 5).map((c) => c.userId)];
  for (let i = 0; i < notifData.length; i++) {
    const n = notifData[i];
    if (!n) continue;
    const notifId = `00000000-0000-0000-0009-${i.toString().padStart(12, '0')}`;
    const targetUser = notificationUserIds[i % notificationUserIds.length]!;
    await prisma.notification.upsert({
      where: { id: notifId },
      update: {},
      create: {
        id: notifId,
        title: n.title,
        body: n.body,
        type: n.type,
        userId: targetUser,
        read: i < 10,
        date: new Date(2026, 3, (i % 9) + 1),
      },
    });
  }

  // ─── Notification Preferences (30+) ────────────────────────────────────────

  const notifTypes: NotifType[] = ['ticket', 'rate', 'assembly', 'document', 'maintenance', 'delinquency', 'payment'];
  const usersForPrefs = [admin1.id, ...condomini.slice(0, 8).map((c) => c.userId)];
  for (const userId of usersForPrefs) {
    for (const type of notifTypes) {
      await prisma.notificationPreference.upsert({
        where: { userId_notificationType: { userId, notificationType: type } },
        update: {},
        create: {
          userId,
          notificationType: type,
          channelApp: true,
          channelEmail: type === 'ticket' || type === 'assembly' || type === 'delinquency',
          channelSms: type === 'delinquency',
        },
      });
    }
  }

  // ─── Agenda Items ──────────────────────────────────────────────────────────
  // AgendaItem is now a PostgreSQL view (agenda_items_view) that aggregates
  // data from rates, assemblies, maintenances, tickets, delinquencies, and
  // communications. No seed data needed — the view auto-populates.

  // ─── SMTP Configs ──────────────────────────────────────────────────────────

  await prisma.smtpConfig.upsert({
    where: { studioId: studio1.id },
    update: {},
    create: {
      studioId: studio1.id,
      smtpHost: 'smtp.studiorossi.it',
      smtpPort: 587,
      smtpUser: 'noreply@studiorossi.it',
      smtpPassword: 'smtp_password_here',
      senderEmail: 'noreply@studiorossi.it',
      senderName: 'Studio Rossi',
      useTls: true,
    },
  });

  // ─── Legal Documents ───────────────────────────────────────────────────────

  await prisma.legalDocument.upsert({
    where: { type_version: { type: 'privacy_policy', version: '1.0' } },
    update: {},
    create: {
      type: 'privacy_policy',
      version: '1.0',
      content: '<h1>Privacy Policy</h1><p>Informativa sul trattamento dei dati personali ai sensi del GDPR.</p>',
      publishedAt: new Date(2026, 0, 1),
    },
  });

  await prisma.legalDocument.upsert({
    where: { type_version: { type: 'terms_of_service', version: '1.0' } },
    update: {},
    create: {
      type: 'terms_of_service',
      version: '1.0',
      content: '<h1>Termini di Servizio</h1><p>Condizioni generali di utilizzo della piattaforma CivicoZero.</p>',
      publishedAt: new Date(2026, 0, 1),
    },
  });

  await prisma.legalDocument.upsert({
    where: { type_version: { type: 'cookie_policy', version: '1.0' } },
    update: {},
    create: {
      type: 'cookie_policy',
      version: '1.0',
      content: "<h1>Cookie Policy</h1><p>Informativa sull'utilizzo dei cookie.</p>",
      publishedAt: new Date(2026, 0, 1),
    },
  });

  // ─── Delinquencies (10+) ───────────────────────────────────────────────────

  type DelinquencyStatus = 'current' | 'due_soon' | 'delinquent' | 'critical';
  const delinquencyData: {
    condIdx: number;
    bId: string;
    owed: number;
    months: number;
    status: DelinquencyStatus;
    sent: number;
    unpaid: number;
  }[] = [
    { condIdx: 12, bId: building3.id, owed: 500, months: 3, status: 'delinquent', sent: 2, unpaid: 1 },
    { condIdx: 14, bId: building3.id, owed: 325, months: 1, status: 'due_soon', sent: 1, unpaid: 1 },
    { condIdx: 0, bId: building1.id, owed: 1500, months: 6, status: 'critical', sent: 4, unpaid: 3 },
    { condIdx: 1, bId: building1.id, owed: 250, months: 1, status: 'due_soon', sent: 0, unpaid: 1 },
    { condIdx: 6, bId: building2.id, owed: 800, months: 4, status: 'delinquent', sent: 3, unpaid: 2 },
    { condIdx: 10, bId: building3.id, owed: 200, months: 1, status: 'due_soon', sent: 1, unpaid: 1 },
    { condIdx: 11, bId: building3.id, owed: 950, months: 5, status: 'critical', sent: 3, unpaid: 2 },
    { condIdx: 13, bId: building3.id, owed: 425, months: 2, status: 'delinquent', sent: 1, unpaid: 1 },
    { condIdx: 15, bId: building4.id, owed: 320, months: 2, status: 'delinquent', sent: 1, unpaid: 1 },
    { condIdx: 16, bId: building4.id, owed: 180, months: 1, status: 'due_soon', sent: 0, unpaid: 1 },
    { condIdx: 17, bId: building4.id, owed: 150, months: 1, status: 'due_soon', sent: 0, unpaid: 1 },
    { condIdx: 7, bId: building2.id, owed: 600, months: 3, status: 'delinquent', sent: 2, unpaid: 2 },
  ];

  for (const d of delinquencyData) {
    const cond = condomini[d.condIdx];
    if (!cond) continue;
    await prisma.delinquency.upsert({
      where: { condominoId_buildingId: { condominoId: cond.id, buildingId: d.bId } },
      update: {},
      create: {
        condominoId: cond.id,
        buildingId: d.bId,
        totalOwed: d.owed,
        monthsOverdue: d.months,
        status: d.status,
        notificationsSent: d.sent,
        unpaidRatesCount: d.unpaid,
      },
    });
  }

  // ─── Email Templates (10+) ─────────────────────────────────────────────────

  const emailTemplates = [
    {
      slug: 'rate-reminder',
      subject: 'Promemoria scadenza rata {{quarter}}',
      body: 'Gentile {{name}}, la rata {{quarter}} {{year}} di EUR {{amount}} scade il {{date}}.',
    },
    {
      slug: 'delinquency-1',
      subject: 'Sollecito pagamento rata',
      body: 'Gentile {{name}}, risulta non pagata la rata di EUR {{amount}}. La preghiamo di provvedere.',
    },
    {
      slug: 'delinquency-2',
      subject: 'Secondo sollecito pagamento',
      body: 'Gentile {{name}}, secondo sollecito per il pagamento di EUR {{amount}}. Procediamo con misure legali se non saldato.',
    },
    {
      slug: 'assembly-convocation',
      subject: 'Convocazione assemblea {{type}}',
      body: 'Si convoca assemblea {{type}} per il {{date}} alle {{time}} presso {{location}}.',
    },
    {
      slug: 'assembly-minutes',
      subject: 'Verbale assemblea {{date}}',
      body: 'In allegato il verbale dell assemblea del {{date}}.',
    },
    {
      slug: 'document-uploaded',
      subject: 'Nuovo documento: {{name}}',
      body: 'E stato caricato un nuovo documento per il condominio: {{name}}.',
    },
    {
      slug: 'maintenance-scheduled',
      subject: 'Manutenzione programmata',
      body: 'Si comunica che il {{date}} sara effettuata la manutenzione: {{title}}.',
    },
    {
      slug: 'ticket-update',
      subject: 'Aggiornamento ticket #{{number}}',
      body: 'Il tuo ticket "{{title}}" e stato aggiornato. Stato attuale: {{status}}.',
    },
    {
      slug: 'welcome-condomino',
      subject: 'Benvenuto in CivicoZero',
      body: 'Benvenuto {{name}}, ecco le credenziali per il portale: {{credentials}}.',
    },
    {
      slug: 'invoice-receipt',
      subject: 'Ricevuta pagamento rata',
      body: 'Confermiamo il pagamento di EUR {{amount}} per la rata {{quarter}} {{year}}.',
    },
  ];

  for (const tmpl of emailTemplates) {
    for (const studio of [studio1, studio2]) {
      await prisma.emailTemplate.upsert({
        where: { studioId_slug: { studioId: studio.id, slug: tmpl.slug } },
        update: {},
        create: {
          studioId: studio.id,
          slug: tmpl.slug,
          subject: tmpl.subject,
          body: tmpl.body,
          variables: [
            'name',
            'amount',
            'date',
            'quarter',
            'year',
            'type',
            'time',
            'location',
            'title',
            'status',
            'number',
            'credentials',
          ],
        },
      });
    }
  }

  // ─── SMTP Config Studio2 ───────────────────────────────────────────────────

  await prisma.smtpConfig.upsert({
    where: { studioId: studio2.id },
    update: {},
    create: {
      studioId: studio2.id,
      smtpHost: 'smtp.studiobianchi.it',
      smtpPort: 587,
      smtpUser: 'noreply@studiobianchi.it',
      smtpPassword: 'smtp_password_here',
      senderEmail: 'noreply@studiobianchi.it',
      senderName: 'Studio Bianchi',
      useTls: true,
    },
  });

  // ─── Payments (10+) ────────────────────────────────────────────────────────

  const subscription1 = await prisma.subscription.findFirst({ where: { studioId: studio1.id } });
  const subscription2 = await prisma.subscription.findFirst({ where: { studioId: studio2.id } });

  for (let i = 0; i < 12; i++) {
    const sub = i < 6 ? subscription1 : subscription2;
    if (!sub) continue;
    const paymentId = `00000000-0000-0000-0090-${i.toString().padStart(12, '0')}`;
    await prisma.payment.upsert({
      where: { id: paymentId },
      update: {},
      create: {
        id: paymentId,
        subscriptionId: sub.id,
        amount: 4900,
        currency: 'eur',
        status: i < 10 ? 'paid' : 'failed',
        stripeInvoiceId: `in_test_${i.toString().padStart(8, '0')}`,
        paidAt: i < 10 ? new Date(2026, i % 12, 1) : null,
      },
    });
  }

  // ─── Annual Reports (10+) ──────────────────────────────────────────────────

  const buildingsForReports = [building1, building2, building3, building4];
  // map (buildingId|year) -> assemblyId for the conclusa assemblies
  const reportAssemblyMap: Record<string, string> = {
    [`${building1.id}|2024`]: assemblyIds[4] ?? '',
    [`${building1.id}|2025`]: assemblyIds[3] ?? '',
    [`${building2.id}|2025`]: assemblyIds[2] ?? '',
    [`${building3.id}|2024`]: assemblyIds[10] ?? '',
    [`${building3.id}|2025`]: assemblyIds[5] ?? '',
  };
  for (let i = 0; i < buildingsForReports.length; i++) {
    const b = buildingsForReports[i];
    if (!b) continue;
    for (const year of [2024, 2025]) {
      const reportId = `00000000-0000-0000-0091-${(i * 2 + (year - 2024)).toString().padStart(12, '0')}`;
      const linkedAssembly = reportAssemblyMap[`${b.id}|${year.toString()}`];
      const isApproved = Boolean(linkedAssembly);
      await prisma.annualReport.upsert({
        where: { id: reportId },
        update: {},
        create: {
          id: reportId,
          buildingId: b.id,
          year,
          status: isApproved ? 'approved' : 'draft',
          totalIncome: 28000 + i * 5000,
          totalExpenses: 26500 + i * 4500,
          balance: 1500 + i * 500,
          aiSummary: `Report annuale ${year.toString()} per ${b.name}`,
          explanatoryNotes: isApproved
            ? 'Bilancio approvato in assemblea ordinaria.'
            : 'Bozza in attesa di approvazione assembleare.',
          ...(linkedAssembly && { assemblyId: linkedAssembly }),
          expenseCategories: {
            create: [
              { category: 'Pulizie', amount: 5000 + i * 500 },
              { category: 'Manutenzione ascensore', amount: 3500 + i * 300 },
              { category: 'Riscaldamento', amount: 8000 + i * 800 },
              { category: 'Energia elettrica parti comuni', amount: 2500 + i * 250 },
              { category: 'Acqua', amount: 1500 + i * 150 },
              { category: 'Assicurazioni', amount: 2400 + i * 200 },
              { category: 'Manutenzioni straordinarie', amount: 3600 + i * 300 },
            ],
          },
        },
      });
      if (linkedAssembly) {
        await prisma.assembly.update({
          where: { id: linkedAssembly },
          data: { annualReportId: reportId },
        });
      }
    }
  }
  // extra draft for current year on building1 to demo edit/approve flow
  const draftReportId = `00000000-0000-0000-0091-000000000099`;
  await prisma.annualReport.upsert({
    where: { id: draftReportId },
    update: {},
    create: {
      id: draftReportId,
      buildingId: building1.id,
      year: 2026,
      status: 'draft',
      totalIncome: 32000,
      totalExpenses: 29000,
      balance: 3000,
      explanatoryNotes: 'Snapshot generato dalle transazioni 2026 in attesa di revisione.',
      expenseCategories: {
        create: [
          { category: 'Pulizie', amount: 5500 },
          { category: 'Manutenzione ascensore', amount: 3800 },
          { category: 'Riscaldamento', amount: 8500 },
          { category: 'Energia elettrica parti comuni', amount: 2700 },
          { category: 'Acqua', amount: 1700 },
          { category: 'Assicurazioni', amount: 2600 },
          { category: 'Manutenzioni straordinarie', amount: 4200 },
        ],
      },
    },
  });

  // ─── Credit Notes (10+) ────────────────────────────────────────────────────

  type CreditNoteType = 'refund' | 'adjustment' | 'correction';
  const creditNoteData: { amount: number; type: CreditNoteType; description: string; condIdx: number; bId: string }[] =
    [
      { amount: 50, type: 'refund', description: 'Rimborso pagamento doppio Q1', condIdx: 0, bId: building1.id },
      {
        amount: 25,
        type: 'adjustment',
        description: 'Aggiustamento millesimi unità modificata',
        condIdx: 1,
        bId: building1.id,
      },
      {
        amount: 75,
        type: 'correction',
        description: 'Correzione errore calcolo bilancio',
        condIdx: 2,
        bId: building1.id,
      },
      { amount: 100, type: 'refund', description: 'Rimborso lavori non eseguiti', condIdx: 6, bId: building2.id },
      {
        amount: 30,
        type: 'adjustment',
        description: 'Aggiustamento per cambio proprieta',
        condIdx: 7,
        bId: building2.id,
      },
      { amount: 150, type: 'refund', description: 'Rimborso eccedenza Q4 2024', condIdx: 10, bId: building3.id },
      { amount: 45, type: 'correction', description: 'Correzione importo rata Q2', condIdx: 11, bId: building3.id },
      {
        amount: 80,
        type: 'adjustment',
        description: 'Compensazione per spese straordinarie',
        condIdx: 12,
        bId: building3.id,
      },
      { amount: 60, type: 'refund', description: 'Rimborso spese acqua non dovute', condIdx: 13, bId: building3.id },
      { amount: 35, type: 'correction', description: 'Correzione errore di battitura', condIdx: 15, bId: building4.id },
      {
        amount: 90,
        type: 'refund',
        description: 'Rimborso assicurazione cambio compagnia',
        condIdx: 16,
        bId: building4.id,
      },
      {
        amount: 40,
        type: 'adjustment',
        description: 'Aggiustamento ripartizione spese',
        condIdx: 17,
        bId: building4.id,
      },
    ];

  // demo: void notes at indices 5 and 10 to exercise the soft-delete flow
  const voidedIndices = new Set([5, 10]);
  for (let i = 0; i < creditNoteData.length; i++) {
    const cn = creditNoteData[i];
    if (!cn) continue;
    const cond = condomini[cn.condIdx];
    if (!cond) continue;
    const cnId = `00000000-0000-0000-0092-${i.toString().padStart(12, '0')}`;
    const txId = `00000000-0000-0000-0093-${i.toString().padStart(12, '0')}`;
    const isVoided = voidedIndices.has(i);
    await prisma.transaction.upsert({
      where: { id: txId },
      update: {},
      create: {
        id: txId,
        date: new Date('2025-12-31'),
        description: `Nota di credito: ${cn.description}`,
        amount: cn.amount,
        type: 'entrata',
        category: 'nota_credito',
        source: 'studio',
        buildingId: cn.bId,
        condominoId: cond.id,
        isActive: !isVoided,
      },
    });
    await prisma.creditNote.upsert({
      where: { id: cnId },
      update: {},
      create: {
        id: cnId,
        unitId: cond.unitId,
        buildingId: cn.bId,
        amount: cn.amount,
        type: cn.type,
        description: cn.description,
        transactionId: txId,
        ...(isVoided && { voidedAt: new Date('2026-01-15') }),
      },
    });
  }

  // ─── Ai Usage (14, one per studio per month per operation) ─────────────────

  type AiOperationType =
    | 'document_analysis'
    | 'bank_parsing'
    | 'balance_summary'
    | 'preventivo_summary'
    | 'bulk_import';
  const aiOps: AiOperationType[] = [
    'document_analysis',
    'bank_parsing',
    'balance_summary',
    'preventivo_summary',
    'bulk_import',
  ];
  const months = ['2026-01', '2026-02', '2026-03', '2026-04'];
  for (const studio of [studio1, studio2]) {
    for (const month of months) {
      for (const op of aiOps) {
        const used = Math.floor(Math.random() * 8);
        const tokensUsed = used * (200 + Math.floor(Math.random() * 800));
        // claude-3-haiku rates: 0.25 USD per 1M input + 1.25 USD per 1M output
        // assumiamo 70% input / 30% output
        const tokensIn = Math.floor(tokensUsed * 0.7);
        const tokensOut = tokensUsed - tokensIn;
        const costUsd = (tokensIn * 0.25 + tokensOut * 1.25) / 1_000_000;
        await prisma.aiUsage.upsert({
          where: { studioId_month_operationType: { studioId: studio.id, month, operationType: op } },
          update: {},
          create: {
            studioId: studio.id,
            month,
            operationType: op,
            used,
            limit: 50,
            tokensUsed,
            costUsd,
          },
        });
      }
    }
  }

  // ─── Ai Jobs (sample con vari stati per popolare admin queue dashboard) ─────

  const aiJobsSeed: Array<{
    suffix: string;
    studioId: string;
    operation: AiOperationType;
    status: string;
    progress: number;
    tokensUsed: number;
    modelUsed: string | null;
    daysAgo: number;
    durationSec: number | null;
    error: string | null;
  }> = [
    {
      suffix: '01',
      studioId: studio1.id,
      operation: 'document_analysis',
      status: 'completed',
      progress: 100,
      tokensUsed: 1840,
      modelUsed: 'anthropic/claude-3-haiku',
      daysAgo: 1,
      durationSec: 4,
      error: null,
    },
    {
      suffix: '02',
      studioId: studio1.id,
      operation: 'document_analysis',
      status: 'completed',
      progress: 100,
      tokensUsed: 920,
      modelUsed: 'anthropic/claude-3-haiku',
      daysAgo: 2,
      durationSec: 3,
      error: null,
    },
    {
      suffix: '03',
      studioId: studio1.id,
      operation: 'balance_summary',
      status: 'completed',
      progress: 100,
      tokensUsed: 4200,
      modelUsed: 'anthropic/claude-3-5-sonnet',
      daysAgo: 3,
      durationSec: 6,
      error: null,
    },
    {
      suffix: '04',
      studioId: studio1.id,
      operation: 'bank_parsing',
      status: 'failed',
      progress: 60,
      tokensUsed: 0,
      modelUsed: null,
      daysAgo: 1,
      durationSec: null,
      error: 'OpenRouter timeout',
    },
    {
      suffix: '05',
      studioId: studio1.id,
      operation: 'bulk_import',
      status: 'dead',
      progress: 30,
      tokensUsed: 0,
      modelUsed: null,
      daysAgo: 5,
      durationSec: null,
      error: 'OPENROUTER_RATE_LIMITED dopo 3 tentativi',
    },
    {
      suffix: '06',
      studioId: studio2.id,
      operation: 'document_analysis',
      status: 'completed',
      progress: 100,
      tokensUsed: 1500,
      modelUsed: 'anthropic/claude-3-haiku',
      daysAgo: 1,
      durationSec: 4,
      error: null,
    },
    {
      suffix: '07',
      studioId: studio2.id,
      operation: 'preventivo_summary',
      status: 'completed',
      progress: 100,
      tokensUsed: 3100,
      modelUsed: 'anthropic/claude-3-5-sonnet',
      daysAgo: 4,
      durationSec: 5,
      error: null,
    },
    {
      suffix: '08',
      studioId: studio2.id,
      operation: 'document_analysis',
      status: 'processing',
      progress: 45,
      tokensUsed: 0,
      modelUsed: null,
      daysAgo: 0,
      durationSec: null,
      error: null,
    },
  ];
  for (const j of aiJobsSeed) {
    const tokensIn = Math.floor(j.tokensUsed * 0.7);
    const tokensOut = j.tokensUsed - tokensIn;
    const haikuCost = (tokensIn * 0.25 + tokensOut * 1.25) / 1_000_000;
    const sonnetCost = (tokensIn * 3 + tokensOut * 15) / 1_000_000;
    const costUsd = j.modelUsed?.includes('sonnet') ? sonnetCost : haikuCost;
    const createdAt = new Date(Date.now() - j.daysAgo * 24 * 60 * 60 * 1000);
    const completedAt = j.durationSec !== null ? new Date(createdAt.getTime() + j.durationSec * 1000) : null;
    await prisma.aiJob.upsert({
      where: { id: `00000000-0000-0000-00ac-0000000000${j.suffix}` },
      update: {},
      create: {
        id: `00000000-0000-0000-00ac-0000000000${j.suffix}`,
        studioId: j.studioId,
        operationType: j.operation,
        status: j.status,
        progress: j.progress,
        tokensUsed: j.tokensUsed,
        modelUsed: j.modelUsed,
        costUsd,
        attempts: j.status === 'dead' ? 3 : j.status === 'failed' ? 1 : 1,
        result:
          j.status === 'completed'
            ? {
                content: `[seed] risultato AI mock per ${j.operation}`,
                disclaimer: 'Risultato seed di test, non reale',
              }
            : null,
        error: j.error,
        createdAt,
        completedAt,
      },
    });
  }

  // ─── Consent Records (one per condomino per consent type) ──────────────────

  type ConsentType = 'privacy_policy' | 'terms_of_service' | 'marketing_email' | 'analytics' | 'data_processing';
  const consentTypes: ConsentType[] = ['privacy_policy', 'terms_of_service', 'data_processing'];
  let consentCounter = 0;
  for (const cond of condomini) {
    for (const type of consentTypes) {
      const consentId = `00000000-0000-0000-0093-${consentCounter.toString().padStart(12, '0')}`;
      consentCounter++;
      await prisma.consentRecord.upsert({
        where: { id: consentId },
        update: {},
        create: {
          id: consentId,
          userId: cond.userId,
          consentType: type,
          policyVersion: '1.0',
          granted: true,
          ipAddress: '127.0.0.1',
          userAgent: 'Mozilla/5.0 Seed Bot',
        },
      });
    }
  }

  // ─── Future agenda items (next 12 months coverage) ────────────────────────

  // Rates 2027 Q1 and Q2 so agenda view has items beyond end of 2026
  for (const cond of condomini) {
    const annualBudget = annualBudgets[cond.buildingId] ?? 10000;
    const amount = ((cond.millesimi / 1000) * annualBudget) / 4;
    const futureQuarters: Array<{ q: 'Q1' | 'Q2'; dueMonth: number }> = [
      { q: 'Q1', dueMonth: 1 },
      { q: 'Q2', dueMonth: 4 },
    ];
    for (const qtr of futureQuarters) {
      await prisma.rate.upsert({
        where: { unitId_year_quarter: { unitId: cond.unitId, year: 2027, quarter: qtr.q } },
        update: {},
        create: {
          unitId: cond.unitId,
          buildingId: cond.buildingId,
          year: 2027,
          quarter: qtr.q,
          amount,
          paidAmount: 0,
          dueDate: new Date(2027, qtr.dueMonth - 1, 15),
          status: 'unpaid',
          paidDate: null,
        },
      });
    }
  }

  // Assemblies convocated across the next 12 months
  const futureAssemblies: { title: string; type: AssType; date: string; bId: string }[] = [
    {
      title: 'Assemblea straordinaria Aurora - lavori facciata',
      type: 'straordinaria',
      date: '2026-06-12',
      bId: building1.id,
    },
    {
      title: 'Assemblea ordinaria Belvedere - bilancio semestrale',
      type: 'ordinaria',
      date: '2026-09-18',
      bId: building2.id,
    },
    {
      title: 'Assemblea ordinaria Imperiale - approvazione preventivo',
      type: 'ordinaria',
      date: '2026-11-20',
      bId: building3.id,
    },
    {
      title: 'Assemblea straordinaria Giardini - sostituzione caldaia',
      type: 'straordinaria',
      date: '2027-02-15',
      bId: building4.id,
    },
  ];
  for (let i = 0; i < futureAssemblies.length; i++) {
    const a = futureAssemblies[i];
    if (!a) continue;
    const aId = `00000000-0000-0000-0077-${i.toString().padStart(12, '0')}`;
    await prisma.assembly.upsert({
      where: { id: aId },
      update: {},
      create: {
        id: aId,
        title: a.title,
        type: a.type,
        status: 'convocata',
        date: new Date(a.date),
        time: '18:00',
        location: 'Sala condominiale',
        buildingId: a.bId,
        totalMillesimi: 1000,
        presentMillesimi: 0,
        quorumRequired: 500,
        quorumReached: false,
      },
    });
  }

  // Maintenances programmed across the next 12 months
  const futureMaintenances: {
    title: string;
    cat: MaintCat;
    prio: MaintPrio;
    date: string;
    bId: string;
    sIdx: number;
  }[] = [
    {
      title: 'Pulizia grondaie semestrale',
      cat: 'altro',
      prio: 'media',
      date: '2026-06-05',
      bId: building1.id,
      sIdx: 0,
    },
    {
      title: 'Revisione impianto elettrico scale',
      cat: 'elettrica',
      prio: 'alta',
      date: '2026-07-10',
      bId: building2.id,
      sIdx: 1,
    },
    { title: 'Verifica estintori comuni', cat: 'altro', prio: 'media', date: '2026-09-15', bId: building3.id, sIdx: 2 },
    {
      title: 'Sostituzione lampade LED vano scale',
      cat: 'elettrica',
      prio: 'bassa',
      date: '2026-10-20',
      bId: building4.id,
      sIdx: 4,
    },
    {
      title: 'Revisione ascensore annuale',
      cat: 'ascensore',
      prio: 'alta',
      date: '2026-12-08',
      bId: building1.id,
      sIdx: 0,
    },
    {
      title: 'Potatura alberi giardino',
      cat: 'giardinaggio',
      prio: 'bassa',
      date: '2027-01-15',
      bId: building4.id,
      sIdx: 4,
    },
    { title: 'Tinteggiatura androne', cat: 'edilizia', prio: 'media', date: '2027-02-22', bId: building2.id, sIdx: 3 },
    {
      title: 'Manutenzione caldaia centralizzata',
      cat: 'idraulica',
      prio: 'alta',
      date: '2027-03-18',
      bId: building3.id,
      sIdx: 0,
    },
  ];
  for (let i = 0; i < futureMaintenances.length; i++) {
    const m = futureMaintenances[i];
    if (!m) continue;
    const mId = `00000000-0000-0000-0066-${i.toString().padStart(12, '0')}`;
    await prisma.maintenance.upsert({
      where: { id: mId },
      update: {},
      create: {
        id: mId,
        title: m.title,
        category: m.cat,
        status: 'programmata',
        priority: m.prio,
        buildingId: m.bId,
        supplierId: suppliers[m.sIdx],
        scheduledDate: new Date(m.date),
      },
    });
  }

  console.log('Seed completed successfully!');
  console.log('Users: superuser + 4 staff/admin + 1 supplier + 18 condomini = 24 users');
  console.log('All passwords: password123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
