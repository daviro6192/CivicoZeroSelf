import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  const testEmail = `e2e-${Date.now()}@test.com`;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  let accessToken: string;
  let refreshCookie: string;

  function extractRefreshCookie(res: request.Response): string {
    const cookies = res.headers['set-cookie'] as unknown as string[];
    const match = cookies?.find((c: string) => c.startsWith('refreshToken='));
    return match ?? '';
  }

  it('POST /auth/register - creates account and returns tokens', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        firstName: 'E2E',
        lastName: 'Test',
        email: testEmail,
        password: 'password123',
        studioName: 'E2E Studio',
        acceptPrivacyPolicy: true,
        acceptTerms: true,
        turnstileToken: 'test-token',
      })
      .expect(201);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeUndefined();
    accessToken = res.body.accessToken;
    refreshCookie = extractRefreshCookie(res);
    expect(refreshCookie).toContain('HttpOnly');
  });

  it('POST /auth/register - rejects duplicate email', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        firstName: 'E2E',
        lastName: 'Test',
        email: testEmail,
        password: 'password123',
        studioName: 'E2E Studio 2',
        acceptPrivacyPolicy: true,
        acceptTerms: true,
        turnstileToken: 'test-token',
      })
      .expect(409);
  });

  it('POST /auth/login - authenticates with valid credentials', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: testEmail, password: 'password123' })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeUndefined();
    accessToken = res.body.accessToken;
    refreshCookie = extractRefreshCookie(res);
    expect(refreshCookie).toContain('HttpOnly');
  });

  it('POST /auth/login - rejects invalid password', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: testEmail, password: 'wrongpassword' })
      .expect(401);
  });

  it('GET /auth/me - returns user profile', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.email).toBe(testEmail);
    expect(res.body.firstName).toBe('E2E');
    expect(res.body.role).toBe('admin');
  });

  it('GET /auth/me - rejects without token', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
  });

  it('POST /auth/refresh - rotates tokens via cookie', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie)
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeUndefined();
    const newCookie = extractRefreshCookie(res);
    expect(newCookie).toContain('HttpOnly');
    expect(newCookie).not.toBe(refreshCookie);
    accessToken = res.body.accessToken;
    refreshCookie = newCookie;
  });

  it('POST /auth/logout - invalidates session', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
  });

  it('POST /contact - submits contact form', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/contact')
      .send({
        name: 'Test User',
        email: 'contact@test.com',
        message: 'This is a test message',
        turnstileToken: 'test-token',
      })
      .expect(201);

    expect(res.body.message).toBe('Contact request submitted');
  });
});
