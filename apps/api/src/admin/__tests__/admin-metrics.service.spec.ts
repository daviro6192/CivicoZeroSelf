import { AdminMetricsService } from '../admin-metrics.service';

function createMocks() {
  return {
    prisma: {
      client: {
        $queryRaw: jest.fn(() => Promise.resolve([{ '?column?': 1 }])),
      },
    },
  };
}

describe('AdminMetricsService', () => {
  let service: AdminMetricsService;
  let mocks: ReturnType<typeof createMocks>;
  let redis: { ping: jest.Mock };
  let storage: { exists: jest.Mock };

  beforeEach(() => {
    mocks = createMocks();
    redis = { ping: jest.fn(() => Promise.resolve('PONG')) };
    storage = { exists: jest.fn(() => Promise.resolve(false)) };
    service = new AdminMetricsService(mocks.prisma as any, redis as any, storage as any);
  });

  it('returns metrics with connected db, redis and garage', async () => {
    const result = await service.getSystemMetrics();
    expect(result.dbStatus).toBe('connected');
    expect(result.redisStatus).toBe('connected');
    expect(result.garageStatus).toBe('connected');
    expect(result.uptime).toBeGreaterThanOrEqual(0);
    expect(result.cpuUsage).toBeGreaterThanOrEqual(0);
    expect(result.cpuUsage).toBeLessThanOrEqual(100);
    expect(result.ramUsage).toBeGreaterThanOrEqual(0);
    expect(result.ramUsage).toBeLessThanOrEqual(100);
  });

  it('reports disconnected db on query error', async () => {
    (mocks.prisma.client.$queryRaw as jest.Mock).mockRejectedValueOnce(new Error('db down'));
    const result = await service.getSystemMetrics();
    expect(result.dbStatus).toBe('disconnected');
  });

  it('reports disconnected redis on ping error', async () => {
    redis.ping.mockRejectedValueOnce(new Error('redis down'));
    const result = await service.getSystemMetrics();
    expect(result.redisStatus).toBe('disconnected');
  });

  it('reports degraded redis when ping returns unexpected value', async () => {
    redis.ping.mockResolvedValueOnce('NOPE');
    const result = await service.getSystemMetrics();
    expect(result.redisStatus).toBe('degraded');
  });

  it('reports disconnected garage on storage error', async () => {
    storage.exists.mockRejectedValueOnce(new Error('garage unreachable'));
    const result = await service.getSystemMetrics();
    expect(result.garageStatus).toBe('disconnected');
  });
});
