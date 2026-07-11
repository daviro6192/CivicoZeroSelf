import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Suppliers (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  let supplierId: string;

  const adminEmail = `e2e-admin-sup-${Date.now()}@test.com`;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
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
        studioName: 'E2E Studio Suppliers',
        acceptPrivacyPolicy: true,
        acceptTerms: true,
        turnstileToken: 'test-token',
      })
      .expect(201);

    accessToken = res.body.accessToken;
  });

  it('POST /suppliers - creates a new supplier', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/suppliers')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        company: 'Idraulica Rossi Srl',
        contact: 'Giuseppe Rossi',
        email: 'info@rossi.it',
        phone: '+39 02 9876543',
        piva: '12345678901',
        iban: 'IT60X0542811101000000654321',
        address: 'Via Verdi 8, 20100 Milano',
        category: 'idraulica',
      })
      .expect(201);

    supplierId = res.body.id;
    expect(res.body.company).toBe('Idraulica Rossi Srl');
    expect(res.body.category).toBe('idraulica');
    expect(res.body.jobsCompleted).toBe(0);
  });

  it('GET /suppliers - lists suppliers with pagination', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/suppliers')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
    expect(res.body.data[0].company).toBe('Idraulica Rossi Srl');
  });

  it('GET /suppliers?search - filters by company name', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/suppliers?search=Rossi')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
  });

  it('GET /suppliers?search - returns empty for non-matching search', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/suppliers?search=NonExistent')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(0);
  });

  it('GET /suppliers?category - filters by category', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/suppliers?category=idraulica')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
  });

  it('GET /suppliers?category - returns empty for non-matching category', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/suppliers?category=pulizie')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(0);
  });

  it('GET /suppliers/:id - returns supplier detail', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.id).toBe(supplierId);
    expect(res.body.company).toBe('Idraulica Rossi Srl');
    expect(res.body.piva).toBe('12345678901');
    expect(res.body).toHaveProperty('iban');
  });

  it('PATCH /suppliers/:id - updates supplier data', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ company: 'Idraulica Rossi & Figli Srl', rating: 4.5, jobsCompleted: 3 })
      .expect(200);

    expect(res.body.company).toBe('Idraulica Rossi & Figli Srl');
    expect(res.body.rating).toBe(4.5);
    expect(res.body.jobsCompleted).toBe(3);
  });

  it('PATCH /suppliers/:id - rejects invalid piva format', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ piva: 'INVALID-PIVA' })
      .expect(400);
  });

  it('PATCH /suppliers/:id - rejects invalid phone format', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ phone: 'not-a-phone' })
      .expect(400);
  });

  it('PATCH /suppliers/:id - rejects invalid iban format', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ iban: 'NOT-AN-IBAN' })
      .expect(400);
  });

  it('GET /suppliers/:id/maintenances - returns empty maintenances', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/suppliers/${supplierId}/maintenances`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(0);
    expect(res.body.meta.total).toBe(0);
  });

  it('GET /suppliers/:id/transactions - returns empty transactions', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/suppliers/${supplierId}/transactions`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(0);
    expect(res.body.meta.total).toBe(0);
  });

  it('DELETE /suppliers/:id - soft deletes supplier', async () => {
    const res = await request(app.getHttpServer())
      .delete(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.message).toBe('Supplier deactivated');
  });

  it('GET /suppliers - deactivated supplier no longer in list', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/suppliers')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(0);
    expect(res.body.meta.total).toBe(0);
  });

  it('GET /suppliers/:id - deactivated supplier returns 404', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);
  });
});
