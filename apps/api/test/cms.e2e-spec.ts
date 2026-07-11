import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { REDIS_CLIENT } from '../src/redis/redis.module';

process.env.SANITY_PROJECT_ID = 'test-project';
process.env.SANITY_DATASET = 'production';
process.env.SANITY_API_TOKEN = 'test-token';
process.env.SANITY_WEBHOOK_SECRET = 'test-secret';

const mockRedis = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  keys: jest.fn().mockResolvedValue([]),
};

const mockSanityPages = [
  { _id: 'home-1', _type: 'homepage', title: 'Home', slug: null, _updatedAt: '2026-01-01' },
  { _id: 'privacy-1', _type: 'legalPage', title: 'Privacy', slug: 'privacy', _updatedAt: '2026-01-01' },
];

jest.mock('@sanity/client', () => ({
  createClient: () => ({
    fetch: jest.fn().mockResolvedValue(mockSanityPages),
  }),
}));

describe('CMS (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(REDIS_CLIENT)
      .useValue(mockRedis)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockRedis.keys.mockResolvedValue([]);
  });

  describe('GET /api/v1/cms/pages', () => {
    it('returns page list', async () => {
      mockRedis.get.mockResolvedValue(null);

      const res = await request(app.getHttpServer()).get('/api/v1/cms/pages').expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('returns cached pages on cache hit', async () => {
      mockRedis.get.mockResolvedValue(JSON.stringify(mockSanityPages));

      const res = await request(app.getHttpServer()).get('/api/v1/cms/pages').expect(200);

      expect(res.body).toEqual(mockSanityPages);
    });
  });

  describe('GET /api/v1/cms/pages/:slug', () => {
    it('returns cached page by slug', async () => {
      const page = { _id: 'home-1', title: 'Home', _type: 'homepage' };
      mockRedis.get.mockResolvedValue(JSON.stringify(page));

      const res = await request(app.getHttpServer()).get('/api/v1/cms/pages/home').expect(200);

      expect(res.body).toEqual(page);
    });

    it('returns page from sanity on cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);

      const res = await request(app.getHttpServer()).get('/api/v1/cms/pages/nonexistent').expect(200);

      expect(res.body).toBeDefined();
    });
  });

  describe('POST /api/v1/cms/webhook', () => {
    it('rejects requests without signature', async () => {
      await request(app.getHttpServer()).post('/api/v1/cms/webhook').send({ _type: 'homepage' }).expect(401);
    });
  });
});
