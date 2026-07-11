import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { STORAGE_SERVICE } from '../src/documents/storage/storage.service';
import { InMemoryStorageService } from '../src/documents/storage/in-memory-storage.service';

const PDF_HEADER = Buffer.from([
  0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a, 0x0a,
]);

function makePdf(sizeBytes: number): Buffer {
  const padding = randomBytes(Math.max(0, sizeBytes - PDF_HEADER.length));
  return Buffer.concat([PDF_HEADER, padding]);
}

function sha256(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}

describe('Documents (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let storage: InMemoryStorageService;
  let accessToken: string;
  let studioId: string;
  let buildingId: string;
  let createdDocId: string;

  const adminEmail = `e2e-doc-${Date.now()}@test.com`;

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY = randomBytes(32).toString('hex');
    storage = new InMemoryStorageService();

    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(STORAGE_SERVICE)
      .useValue(storage)
      .compile();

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
        lastName: 'Doc',
        email: adminEmail,
        password: 'password123',
        studioName: 'E2E Studio Documents',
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

  it('create building fixture', async () => {
    const building = await prisma.client.building.create({
      data: {
        name: 'Condominio Test Documents',
        address: 'Via Docs 1',
        city: 'Milano',
        cap: '20100',
        floors: 3,
        unitsCount: 1,
        heating: 'centralizzato',
        studioId,
      },
    });
    buildingId = building.id;
  });

  it('upload pdf and download returns identical bytes (sha256 match)', async () => {
    const original = makePdf(2048);
    const originalHash = sha256(original);

    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/documents')
      .set('Authorization', `Bearer ${accessToken}`)
      .field('name', 'Bilancio 2026')
      .field('category', 'bilancio')
      .field('buildingId', buildingId)
      .attach('file', original, { filename: 'bilancio.pdf', contentType: 'application/pdf' })
      .expect(201);

    expect(uploadRes.body.id).toBeDefined();
    expect(uploadRes.body.name).toBe('Bilancio 2026');
    expect(uploadRes.body.type).toBe('application/pdf');
    expect(uploadRes.body.size).toBe(original.length);
    createdDocId = uploadRes.body.id;

    const downloadRes = await request(app.getHttpServer())
      .get(`/api/v1/documents/${createdDocId}/download`)
      .set('Authorization', `Bearer ${accessToken}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);

    const downloaded = downloadRes.body as Buffer;
    expect(sha256(downloaded)).toBe(originalHash);
    expect(downloaded.length).toBe(original.length);
  });

  it('list returns the uploaded document scoped to the studio', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/documents')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(createdDocId);
  });

  it('rejects upload with unsupported mime type', async () => {
    const txtBuffer = Buffer.from('plain text content');
    await request(app.getHttpServer())
      .post('/api/v1/documents')
      .set('Authorization', `Bearer ${accessToken}`)
      .field('name', 'Plain text')
      .field('category', 'altro')
      .field('buildingId', buildingId)
      .attach('file', txtBuffer, { filename: 'a.txt', contentType: 'text/plain' })
      .expect(400);
  });

  it('rejects upload above 10mb limit', async () => {
    const big = makePdf(11 * 1024 * 1024);
    await request(app.getHttpServer())
      .post('/api/v1/documents')
      .set('Authorization', `Bearer ${accessToken}`)
      .field('name', 'Too big')
      .field('category', 'bilancio')
      .field('buildingId', buildingId)
      .attach('file', big, { filename: 'big.pdf', contentType: 'application/pdf' })
      .expect(400);
  });

  it('enforces free plan storage quota by lowering plan limit', async () => {
    const studio = await prisma.client.studio.findUnique({ where: { id: studioId } });
    if (!studio) {
      throw new Error('studio missing');
    }
    await prisma.client.plan.update({ where: { id: studio.planId }, data: { maxStorageMb: 0 } });

    const small = makePdf(1024);
    await request(app.getHttpServer())
      .post('/api/v1/documents')
      .set('Authorization', `Bearer ${accessToken}`)
      .field('name', 'Quota test')
      .field('category', 'bilancio')
      .field('buildingId', buildingId)
      .attach('file', small, { filename: 'small.pdf', contentType: 'application/pdf' })
      .expect(403);

    await prisma.client.plan.update({ where: { id: studio.planId }, data: { maxStorageMb: 500 } });
  });

  it('rejects download when document does not belong to user studio', async () => {
    const otherEmail = `e2e-doc-other-${Date.now()}@test.com`;
    const otherRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Other',
        lastName: 'Admin',
        email: otherEmail,
        password: 'password123',
        studioName: 'Other Studio',
        acceptPrivacyPolicy: true,
        acceptTerms: true,
        turnstileToken: 'test-token',
      })
      .expect(201);
    const otherToken = otherRes.body.accessToken;

    await request(app.getHttpServer())
      .get(`/api/v1/documents/${createdDocId}/download`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(404);
  });

  it('exports registro verbali pdf', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/documents/registro/${buildingId}?type=verbali`)
      .set('Authorization', `Bearer ${accessToken}`)
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);

    const buffer = res.body as Buffer;
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-disposition']).toContain('registro-verbali-');
  });

  it('deletes document and removes it from list', async () => {
    await request(app.getHttpServer())
      .delete(`/api/v1/documents/${createdDocId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const list = await request(app.getHttpServer())
      .get('/api/v1/documents')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(list.body.data).toHaveLength(0);
  });
});
