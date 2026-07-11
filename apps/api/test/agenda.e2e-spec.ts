import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Agenda (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let studioId: string;
  let buildingId: string;
  let condominoId: string;
  let rateId: string;
  let ticketId: string;
  let assemblyId: string;
  let maintenanceId: string;

  const adminEmail = `e2e-agenda-${Date.now()}@test.com`;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = module.get(PrismaService);

    const reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Admin',
        lastName: 'Agenda',
        email: adminEmail,
        password: 'password123',
        studioName: 'E2E Studio Agenda',
        acceptPrivacyPolicy: true,
        acceptTerms: true,
        turnstileToken: 'test-token',
      })
      .expect(201);
    accessToken = reg.body.accessToken;

    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    studioId = me.body.studioId;

    const building = await prisma.client.building.create({
      data: {
        name: 'Condominio Agenda E2E',
        address: 'Via Agenda 1',
        city: 'Milano',
        cap: '20100',
        floors: 3,
        unitsCount: 1,
        heating: 'centralizzato',
        studioId,
      },
    });
    buildingId = building.id;

    const condominoUser = await prisma.client.user.create({
      data: {
        firstName: 'Giulia',
        lastName: 'Verdi',
        email: `e2e-agenda-cond-${Date.now()}@test.com`,
        passwordHash: 'x',
        role: 'condomino',
      },
    });
    const condomino = await prisma.client.condomino.create({
      data: {
        userId: condominoUser.id,
        buildingId,
      },
    });
    condominoId = condomino.id;

    const rate = await prisma.client.rate.create({
      data: {
        condominoId,
        buildingId,
        year: 2026,
        quarter: 'Q1',
        amount: '500.00',
        dueDate: new Date('2026-03-31'),
        status: 'unpaid',
      },
    });
    rateId = rate.id;

    const ticket = await prisma.client.ticket.create({
      data: {
        title: 'Perdita acqua agenda',
        description: 'Macchia di umidita',
        category: 'manutenzione',
        status: 'aperto',
        priority: 'alta',
        buildingId,
        condominoId,
      },
    });
    ticketId = ticket.id;

    const assembly = await prisma.client.assembly.create({
      data: {
        title: 'Assemblea ordinaria agenda',
        type: 'ordinaria',
        status: 'convocata',
        date: new Date('2026-05-10'),
        time: '18:00',
        location: 'Sede',
        buildingId,
      },
    });
    assemblyId = assembly.id;

    const maintenance = await prisma.client.maintenance.create({
      data: {
        title: 'Manutenzione ascensore agenda',
        category: 'ascensore',
        status: 'programmata',
        priority: 'media',
        scheduledDate: new Date('2026-05-15'),
        buildingId,
      },
    });
    maintenanceId = maintenance.id;
  });

  afterAll(async () => {
    await prisma.client.maintenance.deleteMany({ where: { id: maintenanceId } });
    await prisma.client.assembly.deleteMany({ where: { id: assemblyId } });
    await prisma.client.ticket.deleteMany({ where: { id: ticketId } });
    await prisma.client.rate.deleteMany({ where: { id: rateId } });
    await prisma.client.condomino.deleteMany({ where: { id: condominoId } });
    await prisma.client.building.deleteMany({ where: { id: buildingId } });
    await app.close();
  });

  it('GET /agenda aggregates items from all four source modules', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/agenda?limit=100')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const types = new Set(res.body.data.map((i: { type: string }) => i.type));
    expect(types.has('rate')).toBe(true);
    expect(types.has('ticket')).toBe(true);
    expect(types.has('assembly')).toBe(true);
    expect(types.has('maintenance')).toBe(true);
  });

  it('GET /agenda links each item back to its source entity via linkedId', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/agenda?limit=100')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const rateItem = res.body.data.find((i: { type: string }) => i.type === 'rate');
    const ticketItem = res.body.data.find((i: { type: string }) => i.type === 'ticket');
    const assemblyItem = res.body.data.find((i: { type: string }) => i.type === 'assembly');
    const maintenanceItem = res.body.data.find((i: { type: string }) => i.type === 'maintenance');

    expect(rateItem.linkedId).toBe(rateId);
    expect(ticketItem.linkedId).toBe(ticketId);
    expect(assemblyItem.linkedId).toBe(assemblyId);
    expect(maintenanceItem.linkedId).toBe(maintenanceId);
  });

  it('GET /agenda?type=rate filters by source module', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/agenda?type=rate')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data.every((i: { type: string }) => i.type === 'rate')).toBe(true);
    expect(res.body.data.some((i: { linkedId: string }) => i.linkedId === rateId)).toBe(true);
  });

  it('GET /agenda?priority=alta filters by priority', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/agenda?priority=alta')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data.every((i: { priority: string }) => i.priority === 'alta')).toBe(true);
  });

  it('GET /agenda?buildingId filters by building', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/agenda?buildingId=${buildingId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data.every((i: { buildingId: string }) => i.buildingId === buildingId)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(4);
  });

  it('GET /agenda?dateFrom&dateTo filters by due date range', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/agenda?dateFrom=2026-05-01&dateTo=2026-05-31')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const ourItems = res.body.data.filter((i: { buildingId: string }) => i.buildingId === buildingId);
    const theTypes = new Set(ourItems.map((i: { type: string }) => i.type));
    expect(theTypes.has('assembly')).toBe(true);
    expect(theTypes.has('maintenance')).toBe(true);
    expect(theTypes.has('rate')).toBe(false);
  });

  it('GET /agenda returns paginated response with meta', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/agenda?page=1&limit=2')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('meta');
    expect(res.body.meta.page).toBe(1);
    expect(res.body.meta.limit).toBe(2);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
  });
});
