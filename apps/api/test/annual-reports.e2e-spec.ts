import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('AnnualReports (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let studioId: string;
  let buildingId: string;
  let condominoId: string;
  let assemblyId: string;
  let reportId: string;

  const adminEmail = `e2e-admin-ar-${Date.now()}@test.com`;
  const condEmail = `e2e-cond-ar-${Date.now()}@test.com`;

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
        studioName: 'E2E Studio Annual Reports',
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

  it('create building, unit, condomino, and 2025 transactions as fixtures', async () => {
    const building = await prisma.client.building.create({
      data: {
        name: 'Condominio Test Annual',
        address: 'Via Test 1',
        city: 'Milano',
        cap: '20100',
        floors: 3,
        unitsCount: 1,
        heating: 'centralizzato',
        studioId,
      },
    });
    buildingId = building.id;

    const unit = await prisma.client.unit.create({
      data: {
        buildingId,
        floor: 1,
        number: '1A',
        type: 'appartamento',
        sqm: 80,
        millesimi: 1000,
      },
    });

    const condRes = await request(app.getHttpServer())
      .post('/api/v1/condomini')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        firstName: 'Mario',
        lastName: 'Rossi',
        email: condEmail,
        buildingId,
        unitId: unit.id,
      })
      .expect(201);
    condominoId = condRes.body.id;

    await prisma.client.transaction.createMany({
      data: [
        {
          buildingId,
          condominoId,
          date: new Date('2025-03-01'),
          description: 'Rata Q1',
          amount: 5000,
          type: 'entrata',
          category: 'rate',
          source: 'building',
        },
        {
          buildingId,
          condominoId,
          date: new Date('2025-06-01'),
          description: 'Rata Q2',
          amount: 5000,
          type: 'entrata',
          category: 'rate',
          source: 'building',
        },
        {
          buildingId,
          date: new Date('2025-04-15'),
          description: 'Pulizie',
          amount: 3000,
          type: 'uscita',
          category: 'pulizie',
          source: 'supplier',
        },
        {
          buildingId,
          date: new Date('2025-08-10'),
          description: 'Energia',
          amount: 5000,
          type: 'uscita',
          category: 'energia',
          source: 'supplier',
        },
      ],
    });

    const assembly = await prisma.client.assembly.create({
      data: {
        title: 'Assemblea bilancio 2025',
        type: 'ordinaria',
        status: 'conclusa',
        date: new Date('2025-12-15'),
        time: '18:00',
        location: 'Sala condominiale',
        buildingId,
      },
    });
    assemblyId = assembly.id;
  });

  it('POST /annual-reports/generate - aggregates 2025 transactions into draft snapshot', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/annual-reports/generate')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ buildingId, year: 2025 })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.status).toBe('draft');
    expect(res.body.totalIncome).toBe(10000);
    expect(res.body.totalExpenses).toBe(8000);
    expect(res.body.balance).toBe(2000);
    expect(res.body.expensesByCategory).toHaveLength(2);
    reportId = res.body.id;
  });

  it('POST /annual-reports/generate - rejects duplicate year', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/annual-reports/generate')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ buildingId, year: 2025 })
      .expect(409);
  });

  it('POST /annual-reports/generate - 400 when no transactions exist', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/annual-reports/generate')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ buildingId, year: 2099 })
      .expect(400);
  });

  it('GET /annual-reports - lists with filter by buildingId and year', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/annual-reports?buildingId=${buildingId}&year=2025`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(reportId);
  });

  it('GET /annual-reports/:id - returns detail with empty budgetComparison when no preventivo', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/annual-reports/${reportId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.id).toBe(reportId);
    expect(res.body.budgetComparison).toBeUndefined();
  });

  it('GET /annual-reports/:id - includes budget comparison when preventivo exists', async () => {
    await prisma.client.balanceSheet.create({
      data: {
        buildingId,
        year: 2025,
        type: 'preventivo',
        total: 9000,
        uploadedBy: studioId,
        lines: {
          create: [
            { category: 'pulizie', amount: 3500 },
            { category: 'energia', amount: 5500 },
          ],
        },
      },
    });

    const res = await request(app.getHttpServer())
      .get(`/api/v1/annual-reports/${reportId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.budgetComparison).toBeDefined();
    expect(res.body.budgetComparison.totalBudgeted).toBe(9000);
    expect(res.body.budgetComparison.totalActual).toBe(8000);
    expect(res.body.budgetComparison.totalDifference).toBe(-1000);
    expect(res.body.budgetComparison.lines).toHaveLength(2);
  });

  it('GET /annual-reports/:id/distribution - distributes by millesimi', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/annual-reports/${reportId}/distribution`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].condominoId).toBe(condominoId);
    expect(res.body[0].totalDue).toBe(8000);
    expect(res.body[0].millesimi).toBe(1000);
  });

  it('PATCH /annual-reports/:id - updates explanatory notes and categories', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/v1/annual-reports/${reportId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        explanatoryNotes: 'Bilancio 2025 con rettifica energia',
        expenseCategories: [
          { category: 'pulizie', amount: 3000 },
          { category: 'energia', amount: 4500 },
        ],
      })
      .expect(200);

    expect(res.body.explanatoryNotes).toBe('Bilancio 2025 con rettifica energia');
    expect(res.body.totalExpenses).toBe(7500);
    expect(res.body.balance).toBe(2500);
  });

  it('POST /annual-reports/:id/approve - moves to approved with assemblyId', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/v1/annual-reports/${reportId}/approve`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ assemblyId })
      .expect(201);

    expect(res.body.status).toBe('approved');
    expect(res.body.assemblyId).toBe(assemblyId);

    const updatedAssembly = await prisma.client.assembly.findUnique({ where: { id: assemblyId } });
    expect(updatedAssembly?.annualReportId).toBe(reportId);
  });

  it('PATCH /annual-reports/:id - 409 when not draft', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/annual-reports/${reportId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ explanatoryNotes: 'no' })
      .expect(409);
  });

  it('POST /annual-reports/:id/approve - 409 when already approved', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/annual-reports/${reportId}/approve`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ assemblyId })
      .expect(409);
  });

  it('DELETE /annual-reports/:id - 409 when not draft', async () => {
    await request(app.getHttpServer())
      .delete(`/api/v1/annual-reports/${reportId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(409);
  });

  it('DELETE /annual-reports/:id - removes a draft created from scratch', async () => {
    await prisma.client.transaction.create({
      data: {
        buildingId,
        date: new Date('2024-05-01'),
        description: 'Pulizie 2024',
        amount: 1000,
        type: 'uscita',
        category: 'pulizie',
        source: 'supplier',
      },
    });

    const draft = await request(app.getHttpServer())
      .post('/api/v1/annual-reports/generate')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ buildingId, year: 2024 })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/api/v1/annual-reports/${draft.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/v1/annual-reports/${draft.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);
  });
});
