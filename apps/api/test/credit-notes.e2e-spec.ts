import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('CreditNotes (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let studioId: string;
  let buildingId: string;
  let condominoId: string;
  let rateId: string;
  let noteId: string;

  const adminEmail = `e2e-admin-cn-${Date.now()}@test.com`;
  const condEmail = `e2e-cond-cn-${Date.now()}@test.com`;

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
        studioName: 'E2E Studio Credit Notes',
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

  it('create building, unit, condomino and rate as fixtures', async () => {
    const building = await prisma.client.building.create({
      data: {
        name: 'Condominio Test Credit Notes',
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

    const rate = await prisma.client.rate.create({
      data: {
        condominoId,
        buildingId,
        year: 2026,
        quarter: 'Q1',
        amount: 1000,
        paidAmount: 200,
        dueDate: new Date('2026-03-31'),
        status: 'partially_paid',
      },
    });
    rateId = rate.id;
  });

  it('POST /credit-notes - creates note without rate, generates entrata transaction', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        amount: 50,
        description: 'rimborso pagamento doppio',
        condominoId,
        buildingId,
        type: 'refund',
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.amount).toBe(50);
    expect(res.body.transactionId).toBeDefined();
    expect(res.body.voidedAt).toBeUndefined();

    const tx = await prisma.client.transaction.findUnique({ where: { id: res.body.transactionId } });
    expect(tx?.type).toBe('entrata');
    expect(tx?.source).toBe('studio');
    expect(Number(tx?.amount)).toBe(50);
    expect(tx?.isActive).toBe(true);
  });

  it('POST /credit-notes - creates note with rateId and updates rate paidAmount', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        amount: 300,
        description: 'conguaglio riscaldamento',
        condominoId,
        buildingId,
        type: 'adjustment',
        rateId,
      })
      .expect(201);

    expect(res.body.rateId).toBe(rateId);
    noteId = res.body.id;

    const updatedRate = await prisma.client.rate.findUnique({ where: { id: rateId } });
    expect(Number(updatedRate?.paidAmount)).toBe(500);
    expect(updatedRate?.status).toBe('partially_paid');
  });

  it('POST /credit-notes - marks rate as paid when full amount covered', async () => {
    const fullRate = await prisma.client.rate.create({
      data: {
        condominoId,
        buildingId,
        year: 2026,
        quarter: 'Q2',
        amount: 1000,
        paidAmount: 200,
        dueDate: new Date('2026-06-30'),
        status: 'partially_paid',
      },
    });

    await request(app.getHttpServer())
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        amount: 800,
        description: 'saldo finale rata',
        condominoId,
        buildingId,
        type: 'correction',
        rateId: fullRate.id,
      })
      .expect(201);

    const updated = await prisma.client.rate.findUnique({ where: { id: fullRate.id } });
    expect(updated?.status).toBe('paid');
    expect(Number(updated?.paidAmount)).toBe(1000);
  });

  it('POST /credit-notes - 400 when amount exceeds rate remainder', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        amount: 5000,
        description: 'troppo grande per la rata',
        condominoId,
        buildingId,
        type: 'refund',
        rateId,
      })
      .expect(400);
  });

  it('POST /credit-notes - 404 when building not in studio', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        amount: 50,
        description: 'wrong building',
        condominoId,
        buildingId: '00000000-0000-0000-0000-000000000000',
        type: 'refund',
      })
      .expect(404);
  });

  it('GET /credit-notes - lists notes excluding voided by default', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/credit-notes?buildingId=${buildingId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
    expect(res.body.data.every((n: { voidedAt: string | null }) => n.voidedAt === undefined)).toBe(true);
  });

  it('GET /credit-notes?type=adjustment - filters by type', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/credit-notes?buildingId=${buildingId}&type=adjustment`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.every((n: { type: string }) => n.type === 'adjustment')).toBe(true);
  });

  it('GET /credit-notes/:id - returns detail', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/credit-notes/${noteId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.id).toBe(noteId);
    expect(res.body.condominoName).toBe('Mario Rossi');
  });

  it('POST /credit-notes/:id/void - voids note and reverts rate paidAmount', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/v1/credit-notes/${noteId}/void`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);

    expect(res.body.voidedAt).toBeDefined();

    const revertedRate = await prisma.client.rate.findUnique({ where: { id: rateId } });
    expect(Number(revertedRate?.paidAmount)).toBe(200);
    expect(revertedRate?.status).toBe('partially_paid');

    const tx = await prisma.client.transaction.findUnique({ where: { id: res.body.transactionId } });
    expect(tx?.isActive).toBe(false);
  });

  it('POST /credit-notes/:id/void - 409 when already voided', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/credit-notes/${noteId}/void`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(409);
  });

  it('GET /credit-notes?includeVoided=true - returns voided notes too', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/credit-notes?buildingId=${buildingId}&includeVoided=true`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const voided = res.body.data.filter((n: { voidedAt: string | null }) => n.voidedAt);
    expect(voided.length).toBeGreaterThanOrEqual(1);
  });
});
