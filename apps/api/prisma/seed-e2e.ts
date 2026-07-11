import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL ?? '';
const adapter = new PrismaPg(connectionString);
const prisma = new PrismaClient({ adapter });

const IDS = {
  PLAN_FREE: '00000000-0000-0000-0000-000000000001',
  PLAN_PRO: '00000000-0000-0000-0000-000000000002',
  STUDIO_MAIN: '00000000-0000-0000-0000-000000000010',
  STUDIO_SECONDARY: '00000000-0000-0000-0000-000000000011',
  USER_STUDIO_ADMIN: '00000000-0000-0000-0000-000000000020',
  USER_SUPER_ADMIN: '00000000-0000-0000-0000-000000000021',
  USER_STAFF: '00000000-0000-0000-0000-000000000022',
  USER_CONDOMINO_1: '00000000-0000-0000-0000-000000000023',
  USER_CONDOMINO_2: '00000000-0000-0000-0000-000000000024',
  USER_SUPPLIER: '00000000-0000-0000-0000-000000000025',
  BUILDING_1: '00000000-0000-0000-0000-000000000101',
  BUILDING_2: '00000000-0000-0000-0000-000000000102',
  BUILDING_3: '00000000-0000-0000-0000-000000000103',
  UNIT_1A: '00000000-0000-0000-0000-000000000201',
  UNIT_1B: '00000000-0000-0000-0000-000000000202',
  UNIT_2A: '00000000-0000-0000-0000-000000000203',
  UNIT_2B: '00000000-0000-0000-0000-000000000204',
  UNIT_3A: '00000000-0000-0000-0000-000000000205',
  CONDOMINO_1: '00000000-0000-0000-0000-000000000301',
  CONDOMINO_2: '00000000-0000-0000-0000-000000000302',
  SUPPLIER_1: '00000000-0000-0000-0000-000000000401',
  SUPPLIER_2: '00000000-0000-0000-0000-000000000402',
  TRANSACTION_1: '00000000-0000-0000-0000-000000000501',
  TRANSACTION_2: '00000000-0000-0000-0000-000000000502',
  TRANSACTION_3: '00000000-0000-0000-0000-000000000503',
  TRANSACTION_4: '00000000-0000-0000-0000-000000000504',
  TRANSACTION_5: '00000000-0000-0000-0000-000000000505',
  RATE_1: '00000000-0000-0000-0000-000000000601',
  RATE_2: '00000000-0000-0000-0000-000000000602',
  TICKET_1: '00000000-0000-0000-0000-000000000701',
  MAINTENANCE_1: '00000000-0000-0000-0000-000000000801',
  ASSEMBLY_1: '00000000-0000-0000-0000-000000000901',
  DOCUMENT_1: '00000000-0000-0000-0000-000000001001',
};

async function main() {
  const start = Date.now();

  const passwordHash = await bcrypt.hash('Test1234!', 10);

  // --- wipe ---
  await prisma.$transaction([
    prisma.assemblyResolution.deleteMany(),
    prisma.assemblyParticipant.deleteMany(),
    prisma.assemblyAgendaItem.deleteMany(),
    prisma.assembly.deleteMany(),
    prisma.communicationRecipient.deleteMany(),
    prisma.communication.deleteMany(),
    prisma.ticketMessage.deleteMany(),
    prisma.ticket.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.notificationPreference.deleteMany(),
    prisma.document.deleteMany(),
    prisma.creditNote.deleteMany(),
    prisma.balanceSheetLine.deleteMany(),
    prisma.balanceSheet.deleteMany(),
    prisma.annualReportExpenseCategory.deleteMany(),
    prisma.annualReport.deleteMany(),
    prisma.delinquency.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.rate.deleteMany(),
    prisma.unitOwnershipHistory.deleteMany(),
    prisma.unit.deleteMany(),
    prisma.maintenance.deleteMany(),
    prisma.condomino.deleteMany(),
    prisma.supplier.deleteMany(),
    prisma.building.deleteMany(),
    prisma.passkey.deleteMany(),
    prisma.session.deleteMany(),
    prisma.consentRecord.deleteMany(),
    prisma.dataExportRequest.deleteMany(),
    prisma.deletionRequest.deleteMany(),
    prisma.dataAccessLog.deleteMany(),
    prisma.emailJob.deleteMany(),
    prisma.emailTemplate.deleteMany(),
    prisma.smtpConfig.deleteMany(),
    prisma.aiUsage.deleteMany(),
    prisma.aiJob.deleteMany(),
    prisma.user.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.studio.deleteMany(),
    prisma.plan.deleteMany(),
    prisma.contactRequest.deleteMany(),
    prisma.legalDocument.deleteMany(),
  ]);
  console.log('[seed-e2e] wiped existing data');

  // --- plans ---
  await prisma.plan.createMany({
    data: [
      {
        id: IDS.PLAN_FREE,
        name: 'Free',
        price: 0,
        period: 'month',
        maxBuildings: 1,
        maxSessions: 2,
        maxStaff: 0,
        maxStorageMb: 100,
        moduleFinance: false,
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
      },
      {
        id: IDS.PLAN_PRO,
        name: 'Pro',
        price: 29.9,
        period: 'month',
        isPublic: true,
        maxBuildings: 50,
        maxSessions: 10,
        maxStaff: 5,
        maxStorageMb: 5000,
        moduleFinance: true,
        moduleDelinquency: true,
        moduleAssemblies: true,
        moduleAi: true,
        moduleCommunications: true,
        moduleTicketing: true,
        moduleSmtpCustom: true,
        aiDocumentAnalysis: 100,
        aiBankParsing: 100,
        aiBalanceSummary: 100,
        aiPreventivoSummary: 100,
        aiBulkImport: 100,
      },
    ],
  });
  console.log('[seed-e2e] created 2 plans');

  // --- studios ---
  await prisma.studio.createMany({
    data: [
      {
        id: IDS.STUDIO_MAIN,
        name: 'Studio E2E',
        city: 'Milano',
        address: 'Via Test 1',
        phone: '0200000001',
        email: 'studio@e2e.test',
        planId: IDS.PLAN_PRO,
      },
      {
        id: IDS.STUDIO_SECONDARY,
        name: 'Studio Isolation',
        city: 'Roma',
        address: 'Via Isolamento 1',
        phone: '0600000001',
        email: 'studio2@e2e.test',
        planId: IDS.PLAN_FREE,
      },
    ],
  });
  console.log('[seed-e2e] created 2 studios');

  // --- users ---
  await prisma.user.createMany({
    data: [
      {
        id: IDS.USER_STUDIO_ADMIN,
        firstName: 'Admin',
        lastName: 'Studio',
        email: 'studio-admin@e2e.test',
        passwordHash,
        role: 'admin',
        isActive: true,
        onboardingCompleted: true,
        studioId: IDS.STUDIO_MAIN,
      },
      {
        id: IDS.USER_SUPER_ADMIN,
        firstName: 'Super',
        lastName: 'Admin',
        email: 'super-admin@e2e.test',
        passwordHash,
        role: 'superuser',
        isActive: true,
        onboardingCompleted: true,
        studioId: IDS.STUDIO_MAIN,
      },
      {
        id: IDS.USER_STAFF,
        firstName: 'Staff',
        lastName: 'Member',
        email: 'staff@e2e.test',
        passwordHash,
        role: 'staff',
        isActive: true,
        onboardingCompleted: true,
        studioId: IDS.STUDIO_MAIN,
      },
      {
        id: IDS.USER_CONDOMINO_1,
        firstName: 'Mario',
        lastName: 'Rossi',
        email: 'condomino@e2e.test',
        passwordHash,
        role: 'condomino',
        isActive: true,
        onboardingCompleted: true,
        studioId: IDS.STUDIO_MAIN,
      },
      {
        id: IDS.USER_CONDOMINO_2,
        firstName: 'Luigi',
        lastName: 'Verdi',
        email: 'condomino2@e2e.test',
        passwordHash,
        role: 'condomino',
        isActive: true,
        onboardingCompleted: true,
        studioId: IDS.STUDIO_MAIN,
      },
      {
        id: IDS.USER_SUPPLIER,
        firstName: 'Fornitore',
        lastName: 'Test',
        email: 'supplier@e2e.test',
        passwordHash,
        role: 'supplier',
        isActive: true,
        onboardingCompleted: true,
        studioId: IDS.STUDIO_MAIN,
      },
    ],
  });
  console.log('[seed-e2e] created 6 users');

  // --- buildings ---
  await prisma.building.createMany({
    data: [
      {
        id: IDS.BUILDING_1,
        name: 'Condominio Roma 1',
        address: 'Via Roma 1',
        city: 'Milano',
        cap: '20100',
        floors: 5,
        unitsCount: 2,
        elevator: true,
        heating: 'centralizzato',
        yearBuilt: 2000,
        fiscalYearStartMonth: 1,
        balance: 15000,
        studioId: IDS.STUDIO_MAIN,
      },
      {
        id: IDS.BUILDING_2,
        name: 'Condominio Verdi 5',
        address: 'Via Verdi 5',
        city: 'Roma',
        cap: '00100',
        floors: 3,
        unitsCount: 2,
        elevator: false,
        heating: 'autonomo',
        yearBuilt: 1990,
        fiscalYearStartMonth: 1,
        balance: 8000,
        studioId: IDS.STUDIO_MAIN,
      },
      {
        id: IDS.BUILDING_3,
        name: 'Condominio Dante 10',
        address: 'Via Dante 10',
        city: 'Torino',
        cap: '10100',
        floors: 4,
        unitsCount: 1,
        elevator: true,
        heating: 'centralizzato',
        yearBuilt: 2010,
        fiscalYearStartMonth: 1,
        balance: 20000,
        studioId: IDS.STUDIO_MAIN,
      },
    ],
  });

  // --- condomini ---
  await prisma.condomino.createMany({
    data: [
      {
        id: IDS.CONDOMINO_1,
        userId: IDS.USER_CONDOMINO_1,
        phone: '3331111111',
        codiceFiscale: 'RSSMRA80A01H501X',
        isActive: true,
        buildingId: IDS.BUILDING_1,
      },
      {
        id: IDS.CONDOMINO_2,
        userId: IDS.USER_CONDOMINO_2,
        phone: '3332222222',
        codiceFiscale: 'VRDLGI85B02F205Y',
        isActive: true,
        buildingId: IDS.BUILDING_2,
      },
    ],
  });

  // --- units ---
  await prisma.unit.createMany({
    data: [
      {
        id: IDS.UNIT_1A,
        buildingId: IDS.BUILDING_1,
        floor: 1,
        number: '1A',
        type: 'appartamento',
        sqm: 80,
        millesimi: 250,
      },
      {
        id: IDS.UNIT_1B,
        buildingId: IDS.BUILDING_1,
        floor: 2,
        number: '1B',
        type: 'appartamento',
        sqm: 65,
        millesimi: 200,
      },
      {
        id: IDS.UNIT_2A,
        buildingId: IDS.BUILDING_2,
        floor: 1,
        number: '2A',
        type: 'appartamento',
        sqm: 90,
        millesimi: 300,
      },
      {
        id: IDS.UNIT_2B,
        buildingId: IDS.BUILDING_2,
        floor: 2,
        number: '2B',
        type: 'appartamento',
        sqm: 45,
        millesimi: 150,
      },
      {
        id: IDS.UNIT_3A,
        buildingId: IDS.BUILDING_3,
        floor: 1,
        number: '3A',
        type: 'appartamento',
        sqm: 120,
        millesimi: 400,
      },
    ],
  });

  // --- unit_condomini (titolari) ---
  await prisma.unitCondomino.createMany({
    data: [
      { unitId: IDS.UNIT_1A, condominoId: IDS.CONDOMINO_1, titolo: 'proprietario' },
      { unitId: IDS.UNIT_2A, condominoId: IDS.CONDOMINO_2, titolo: 'affittuario' },
    ],
  });
  console.log('[seed-e2e] created 3 buildings, 5 units, 2 condomini');

  // --- suppliers ---
  await prisma.supplier.createMany({
    data: [
      {
        id: IDS.SUPPLIER_1,
        company: 'Idraulica Pronto Intervento',
        contact: 'Giuseppe Bianchi',
        email: 'idraulica@e2e.test',
        phone: '3339999901',
        piva: '01234567890',
        category: 'idraulica',
        rating: 4.5,
        jobsCompleted: 12,
        studioId: IDS.STUDIO_MAIN,
        userId: IDS.USER_SUPPLIER,
      },
      {
        id: IDS.SUPPLIER_2,
        company: 'Elettricista 24h',
        contact: 'Marco Neri',
        email: 'elettricista@e2e.test',
        phone: '3339999902',
        piva: '09876543210',
        category: 'elettricista',
        rating: 4.0,
        jobsCompleted: 8,
        studioId: IDS.STUDIO_MAIN,
      },
    ],
  });
  console.log('[seed-e2e] created 2 suppliers');

  // --- transactions ---
  await prisma.transaction.createMany({
    data: [
      {
        id: IDS.TRANSACTION_1,
        date: new Date('2026-01-15'),
        description: 'Quota condominiale gennaio',
        amount: 500,
        type: 'entrata',
        category: 'quote condominiali',
        source: 'building',
        buildingId: IDS.BUILDING_1,
        condominoId: IDS.CONDOMINO_1,
      },
      {
        id: IDS.TRANSACTION_2,
        date: new Date('2026-02-15'),
        description: 'Quota condominiale febbraio',
        amount: 500,
        type: 'entrata',
        category: 'quote condominiali',
        source: 'building',
        buildingId: IDS.BUILDING_1,
        condominoId: IDS.CONDOMINO_1,
      },
      {
        id: IDS.TRANSACTION_3,
        date: new Date('2026-03-10'),
        description: 'Quota condominiale marzo',
        amount: 300,
        type: 'entrata',
        category: 'quote condominiali',
        source: 'building',
        buildingId: IDS.BUILDING_1,
      },
      {
        id: IDS.TRANSACTION_4,
        date: new Date('2026-01-20'),
        description: 'Bolletta luce scale',
        amount: 250,
        type: 'uscita',
        category: 'utenze',
        source: 'building',
        buildingId: IDS.BUILDING_1,
      },
      {
        id: IDS.TRANSACTION_5,
        date: new Date('2026-02-28'),
        description: 'Manutenzione ascensore',
        amount: 1200,
        type: 'uscita',
        category: 'intervento',
        source: 'supplier',
        buildingId: IDS.BUILDING_1,
        supplierId: IDS.SUPPLIER_1,
      },
    ],
  });

  // --- rates ---
  await prisma.rate.createMany({
    data: [
      {
        id: IDS.RATE_1,
        unitId: IDS.UNIT_1A,
        buildingId: IDS.BUILDING_1,
        year: 2026,
        quarter: 'Q1',
        amount: 750,
        paidAmount: 750,
        status: 'paid',
        paidDate: new Date('2026-03-15'),
        dueDate: new Date('2026-03-31'),
      },
      {
        id: IDS.RATE_2,
        unitId: IDS.UNIT_1A,
        buildingId: IDS.BUILDING_1,
        year: 2026,
        quarter: 'Q2',
        amount: 750,
        paidAmount: 0,
        status: 'unpaid',
        dueDate: new Date('2026-06-30'),
      },
    ],
  });
  console.log('[seed-e2e] created 5 transactions, 2 rates');

  // --- ticket ---
  await prisma.ticket.create({
    data: {
      id: IDS.TICKET_1,
      title: 'Rumore molesto piano 3',
      description: 'Segnalazione di rumore molesto proveniente dal piano 3 in orario notturno.',
      category: 'disturbo',
      status: 'aperto',
      priority: 'media',
      buildingId: IDS.BUILDING_1,
      condominoId: IDS.CONDOMINO_2,
    },
  });

  // --- maintenance ---
  await prisma.maintenance.create({
    data: {
      id: IDS.MAINTENANCE_1,
      title: 'Revisione ascensore',
      category: 'ascensore',
      status: 'in_attesa',
      priority: 'alta',
      cost: 2500,
      buildingId: IDS.BUILDING_1,
      supplierId: IDS.SUPPLIER_1,
    },
  });

  // --- assembly ---
  await prisma.assembly.create({
    data: {
      id: IDS.ASSEMBLY_1,
      title: 'Assemblea ordinaria 2026',
      type: 'ordinaria',
      status: 'bozza',
      date: new Date('2026-06-15'),
      time: '18:00',
      location: 'Sala riunioni Via Roma 1',
      buildingId: IDS.BUILDING_1,
    },
  });

  // --- document ---
  await prisma.document.create({
    data: {
      id: IDS.DOCUMENT_1,
      name: 'Verbale assemblea 2025',
      category: 'verbale',
      type: 'application/pdf',
      size: 150000,
      s3Key: 'documents/verbale-2025.pdf',
      buildingId: IDS.BUILDING_1,
      uploadedById: IDS.USER_STUDIO_ADMIN,
    },
  });
  console.log('[seed-e2e] created 1 ticket, 1 maintenance, 1 assembly, 1 document');

  console.log(`[seed-e2e] done in ${Date.now() - start}ms`);
}

main()
  .catch((e) => {
    console.error('[seed-e2e] ERROR:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
