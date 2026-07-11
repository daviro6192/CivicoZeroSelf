import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Condomini (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let studioId: string;
  let buildingId: string;
  let unitId: string;
  let condominoId: string;

  const adminEmail = `e2e-admin-${Date.now()}@test.com`;
  const condominoEmail = `e2e-cond-${Date.now()}@test.com`;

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
        studioName: 'E2E Studio Condomini',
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

  it('create building and unit as test fixtures', async () => {
    const building = await prisma.client.building.create({
      data: {
        name: 'Condominio Test E2E',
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
        millesimi: 55.5,
      },
    });
    unitId = unit.id;
  });

  it('POST /condomini - creates a new condomino', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/condomini')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        firstName: 'Mario',
        lastName: 'Rossi',
        email: condominoEmail,
        buildingId,
        unitId,
      })
      .expect(201);

    condominoId = res.body.id;
    expect(res.body.firstName).toBe('Mario');
    expect(res.body.lastName).toBe('Rossi');
    expect(res.body.email).toBe(condominoEmail);
    expect(res.body.buildingName).toBe('Condominio Test E2E');
    expect(res.body.unitNumber).toBe('1A');
  });

  it('POST /condomini - rejects duplicate email', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/condomini')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        firstName: 'Altro',
        lastName: 'Utente',
        email: condominoEmail,
        buildingId,
        unitId,
      })
      .expect(409);
  });

  it('GET /condomini - lists condomini with pagination', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/condomini')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
    expect(res.body.data[0].firstName).toBe('Mario');
  });

  it('GET /condomini?search - filters by search term', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/condomini?search=Mario')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
  });

  it('GET /condomini/:condominoId - returns condomino detail', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/condomini/${condominoId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.id).toBe(condominoId);
    expect(res.body.firstName).toBe('Mario');
    expect(res.body).not.toHaveProperty('activationToken');
    expect(res.body).toHaveProperty('totalUnpaid');
  });

  it('PATCH /condomini/:id - updates condomino data', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/v1/condomini/${condominoId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ firstName: 'Luigi', residenza: 'Via Nuova 10, Milano' })
      .expect(200);

    expect(res.body.firstName).toBe('Luigi');
    expect(res.body.residenza).toBe('Via Nuova 10, Milano');
  });

  it('POST /condomini/:id/invite - sends invite', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/v1/condomini/${condominoId}/invite`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ sendEmail: true })
      .expect(201);

    expect(res.body.message).toBe('Invite sent');
  });

  it('GET /condomini/:id/rates - returns empty rates', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/condomini/${condominoId}/rates`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(0);
    expect(res.body.meta.total).toBe(0);
  });

  it('DELETE /condomini/:id - soft deletes condomino', async () => {
    const res = await request(app.getHttpServer())
      .delete(`/api/v1/condomini/${condominoId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.message).toBe('Condomino deactivated');
  });

  it('GET /condomini/:id - deactivated condomino still accessible', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/condomini/${condominoId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.isActive).toBe(false);
  });
});
