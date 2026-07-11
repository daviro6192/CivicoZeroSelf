import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Transactions (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let studioId: string;
  let buildingId: string;
  let transactionId: string;

  const adminEmail = `e2e-admin-tx-${Date.now()}@test.com`;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = module.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('register admin and get token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Admin',
        lastName: 'E2E',
        email: adminEmail,
        password: 'password123',
        studioName: 'E2E Studio Transactions',
        acceptPrivacyPolicy: true,
        acceptTerms: true,
        turnstileToken: 'test-token',
      })
      .expect(201);

    accessToken = res.body.accessToken;

    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    studioId = me.body.studioId;
  });

  it('create building as test fixture', async () => {
    const building = await prisma.client.building.create({
      data: {
        name: 'Condominio Test Transactions',
        address: 'Via Test 1',
        city: 'Milano',
        cap: '20100',
        floors: 3,
        unitsCount: 6,
        heating: 'centralizzato',
        studioId,
      },
    });
    buildingId = building.id;
  });

  it('POST /transactions - creates a new transaction', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/transactions')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        date: '2026-03-15',
        description: 'Pulizia scale marzo 2026',
        amount: 250,
        type: 'uscita',
        category: 'pulizie',
        source: 'supplier',
        buildingId,
        netAmount: 204.92,
        vatRate: 22,
      })
      .expect(201);

    expect(res.body.transaction).toBeDefined();
    expect(res.body.warning).toBeUndefined();
    transactionId = res.body.transaction.id;
    expect(res.body.transaction.description).toBe('Pulizia scale marzo 2026');
    expect(res.body.transaction.amount).toBe(250);
    expect(res.body.transaction.vatAmount).toBeCloseTo(45.08, 1);
  });

  it('POST /transactions - detects duplicate', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/transactions')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        date: '2026-03-15',
        description: 'Pulizia scale marzo 2026',
        amount: 250,
        type: 'uscita',
        category: 'pulizie',
        source: 'supplier',
        buildingId,
      })
      .expect(201);

    expect(res.body.warning).toContain('duplicate');
    expect(res.body.duplicates).toHaveLength(1);
    expect(res.body.transaction).toBeUndefined();
  });

  it('POST /transactions - force create bypasses dedup', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/transactions')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        date: '2026-03-15',
        description: 'Pulizia scale marzo 2026',
        amount: 250,
        type: 'uscita',
        category: 'pulizie',
        source: 'supplier',
        buildingId,
        forceCreate: true,
      })
      .expect(201);

    expect(res.body.transaction).toBeDefined();
    expect(res.body.warning).toBeUndefined();
  });

  it('POST /transactions - creates income transaction', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/transactions')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        date: '2026-03-01',
        description: 'Rata Q1 condomino Bianchi',
        amount: 1500,
        type: 'entrata',
        category: 'rate',
        source: 'building',
        buildingId,
      })
      .expect(201);

    expect(res.body.transaction.type).toBe('entrata');
  });

  it('GET /transactions - lists transactions with pagination', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/transactions')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
    expect(res.body.meta).toHaveProperty('total');
  });

  it('GET /transactions?type - filters by type', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/transactions?type=entrata')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].type).toBe('entrata');
  });

  it('GET /transactions?category - filters by category', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/transactions?category=pulizie')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it('GET /transactions?search - filters by description', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/transactions?search=Rata')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].description).toContain('Rata');
  });

  it('GET /transactions?dateFrom&dateTo - filters by date range', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/transactions?dateFrom=2026-03-10&dateTo=2026-03-20')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it('GET /transactions/:id - returns transaction detail', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.id).toBe(transactionId);
    expect(res.body.description).toBe('Pulizia scale marzo 2026');
    expect(res.body.buildingName).toBe('Condominio Test Transactions');
  });

  it('PATCH /transactions/:id - updates transaction', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/v1/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ description: 'Pulizia scale aggiornata', amount: 300 })
      .expect(200);

    expect(res.body.description).toBe('Pulizia scale aggiornata');
    expect(res.body.amount).toBe(300);
  });

  it('GET /transactions/balance - returns cash balance', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/transactions/balance?buildingId=${buildingId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.buildingId).toBe(buildingId);
    expect(res.body.totalIncome).toBeGreaterThan(0);
    expect(res.body.totalExpenses).toBeGreaterThan(0);
    expect(res.body.balance).toBe(res.body.totalIncome - res.body.totalExpenses);
  });

  it('GET /transactions/reserve-fund - returns reserve fund status (no consuntivo)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/transactions/reserve-fund?buildingId=${buildingId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.buildingId).toBe(buildingId);
    expect(res.body.isCompliant).toBe(true);
    expect(res.body.reserveFundMinimum).toBe(0);
  });

  it('GET /transactions/reserve-fund - returns status with consuntivo', async () => {
    await prisma.client.balanceSheet.create({
      data: {
        buildingId,
        year: 2025,
        type: 'consuntivo',
        total: 100000,
        uploadedBy: studioId,
      },
    });

    const res = await request(app.getHttpServer())
      .get(`/api/v1/transactions/reserve-fund?buildingId=${buildingId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.reserveFundMinimum).toBe(5000);
    expect(res.body.lastConsuntivoYear).toBe(2025);
    expect(typeof res.body.isCompliant).toBe('boolean');
  });

  it('DELETE /transactions/:id - soft deletes transaction', async () => {
    const res = await request(app.getHttpServer())
      .delete(`/api/v1/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.message).toBe('Transaction deactivated');
  });

  it('GET /transactions/:id - deactivated transaction returns 404', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);
  });
});
