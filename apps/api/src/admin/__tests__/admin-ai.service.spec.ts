import { AdminAiService } from '../admin-ai.service';

const MOCK_STUDIO_AI = {
  id: 'st1',
  name: 'Studio Rossi',
  plan: { name: 'Pro' },
  aiUsages: [
    { used: 30, limit: 50, tokensUsed: 1200, costUsd: 0.0035 },
    { used: 12, limit: 45, tokensUsed: 800, costUsd: 0.002 },
  ],
};

function createMocks() {
  return {
    prisma: {
      client: {
        studio: {
          findMany: jest.fn(() => Promise.resolve([MOCK_STUDIO_AI])),
          findUnique: jest.fn(() => Promise.resolve({ id: 'st1' })),
        },
        aiJob: {
          groupBy: jest.fn(() => Promise.resolve([])),
          findMany: jest.fn(() => Promise.resolve([])),
        },
        aiQuotaOverride: {
          create: jest.fn(),
        },
      },
    },
  };
}

describe('AdminAiService', () => {
  let service: AdminAiService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new AdminAiService(mocks.prisma as any);
  });

  describe('listAiUsage', () => {
    it('aggregates usage per studio for given month', async () => {
      const result = await service.listAiUsage('2026-04');
      expect(mocks.prisma.client.studio.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({ aiUsages: { where: { month: '2026-04' } } }),
        }),
      );
      expect(result).toMatchObject([
        {
          studioId: 'st1',
          studioName: 'Studio Rossi',
          plan: 'Pro',
          operationsUsed: 42,
          quota: 95,
          tokensConsumed: 2000,
          costUsd: 0.0055,
        },
      ]);
    });

    it('uses current month when none provided', async () => {
      (mocks.prisma.client.studio.findMany as jest.Mock).mockResolvedValueOnce([]);
      await service.listAiUsage();
      const expectedMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
      expect(mocks.prisma.client.studio.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({ aiUsages: { where: { month: expectedMonth } } }),
        }),
      );
    });

    it('returns zero counts when studio has no usage entries', async () => {
      (mocks.prisma.client.studio.findMany as jest.Mock).mockResolvedValueOnce([{ ...MOCK_STUDIO_AI, aiUsages: [] }]);
      const result = await service.listAiUsage('2026-04');
      expect(result[0]).toMatchObject({ operationsUsed: 0, quota: 0, tokensConsumed: 0 });
    });
  });

  describe('getAiQueueStats', () => {
    it('aggregates AI queue stats and maps pending to queued', async () => {
      (mocks.prisma.client.aiJob.groupBy as jest.Mock).mockResolvedValueOnce([
        { status: 'pending', _count: 4 },
        { status: 'processing', _count: 2 },
        { status: 'completed', _count: 30 },
        { status: 'failed', _count: 1 },
        { status: 'dead_letter', _count: 3 },
        { status: 'unknown', _count: 99 },
      ]);
      const result = await service.getAiQueueStats();
      expect(result).toEqual({ queued: 4, processing: 2, completed: 30, failed: 1, dead: 3 });
    });
  });

  describe('listAiQueueJobs', () => {
    it('returns mapped jobs with computed durationMs', async () => {
      (mocks.prisma.client.aiJob.findMany as jest.Mock).mockResolvedValueOnce([
        {
          id: 'a1',
          operationType: 'documentAnalysis',
          status: 'completed',
          createdAt: new Date('2026-04-01T10:00:00Z'),
          completedAt: new Date('2026-04-01T10:00:08Z'),
          error: null,
        },
        {
          id: 'a2',
          operationType: 'bankParsing',
          status: 'pending',
          createdAt: new Date('2026-04-01T10:01:00Z'),
          completedAt: null,
          error: null,
        },
      ]);
      const result = await service.listAiQueueJobs();
      expect(result[0]).toMatchObject({ id: 'a1', durationMs: 8000, completedAt: '2026-04-01T10:00:08.000Z' });
      expect(result[1]?.durationMs).toBeUndefined();
    });
  });

  describe('createAiQuotaOverride', () => {
    it('persists override and returns dto', async () => {
      (mocks.prisma.client.aiQuotaOverride.create as jest.Mock).mockResolvedValueOnce({
        id: 'ovr1',
        studioId: 'st1',
        operationType: 'documentAnalysis',
        newQuota: 200,
        effectiveFrom: new Date('2026-05-01T00:00:00Z'),
        createdAt: new Date('2026-04-15T10:00:00Z'),
      });
      const result = await service.createAiQuotaOverride(
        'st1',
        { operationType: 'documentAnalysis', newQuota: 200, effectiveFrom: '2026-05-01T00:00:00Z' } as any,
        'user1',
      );
      expect(result).toMatchObject({
        id: 'ovr1',
        studioId: 'st1',
        operationType: 'documentAnalysis',
        newQuota: 200,
        effectiveFrom: '2026-05-01T00:00:00.000Z',
      });
    });

    it('throws when studio not found', async () => {
      (mocks.prisma.client.studio.findUnique as jest.Mock).mockResolvedValueOnce(null);
      await expect(
        service.createAiQuotaOverride('st-missing', { operationType: 'documentAnalysis', newQuota: 1 } as any, 'u1'),
      ).rejects.toThrow('STUDIO_NOT_FOUND');
    });
  });
});
