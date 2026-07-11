import { NotFoundException } from '@nestjs/common';
import type Redis from 'ioredis';
import { PlanFeaturesService } from './plan-features.service';
import type { PrismaService } from '../prisma/prisma.service';

function basePlan() {
  return {
    id: 'p1',
    name: 'Pro',
    maxBuildings: 10,
    maxSessions: 3,
    maxStaff: 5,
    maxStorageMb: 5000,
    moduleFinance: true,
    moduleDelinquency: true,
    moduleAssemblies: true,
    moduleAi: false,
    moduleCommunications: true,
    moduleTicketing: true,
    moduleSmtpCustom: false,
    aiDocumentAnalysis: 0,
    aiBankParsing: 0,
    aiBalanceSummary: 0,
    aiPreventivoSummary: 0,
    aiBulkImport: 0,
  };
}

function createMocks() {
  return {
    prisma: {
      client: {
        studio: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'st1', plan: basePlan() })),
          findMany: jest.fn(() => Promise.resolve([{ id: 'st1' }, { id: 'st2' }])),
        },
      },
    },
    redis: {
      get: jest.fn(() => Promise.resolve(null)),
      set: jest.fn(() => Promise.resolve('OK')),
      del: jest.fn(() => Promise.resolve(1)),
    },
  };
}

describe('PlanFeaturesService', () => {
  let service: PlanFeaturesService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new PlanFeaturesService(mocks.prisma as unknown as PrismaService, mocks.redis as unknown as Redis);
  });

  describe('get', () => {
    it('queries db and caches result on miss', async () => {
      const result = await service.get('st1');
      expect(result.planId).toBe('p1');
      expect(result.config.moduleFinance).toBe(true);
      expect(mocks.prisma.client.studio.findUnique).toHaveBeenCalled();
      expect(mocks.redis.set).toHaveBeenCalledWith('plan:studio:st1', expect.any(String), 'EX', 300);
    });

    it('returns cached value without db call on hit', async () => {
      const cached = { planId: 'p1', planName: 'Pro', config: { moduleFinance: false } };
      (mocks.redis.get as jest.Mock).mockResolvedValueOnce(JSON.stringify(cached));
      const result = await service.get('st1');
      expect(result).toEqual(cached);
      expect(mocks.prisma.client.studio.findUnique).not.toHaveBeenCalled();
    });

    it('falls back to db when cache value corrupted', async () => {
      (mocks.redis.get as jest.Mock).mockResolvedValueOnce('not-json');
      const result = await service.get('st1');
      expect(result.planId).toBe('p1');
      expect(mocks.redis.del).toHaveBeenCalledWith('plan:studio:st1');
    });

    it('throws NotFoundException when studio missing', async () => {
      (mocks.prisma.client.studio.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.get('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('hasModule', () => {
    it('returns true when module enabled', async () => {
      await expect(service.hasModule('st1', 'moduleFinance')).resolves.toBe(true);
    });

    it('returns false when module disabled', async () => {
      await expect(service.hasModule('st1', 'moduleAi')).resolves.toBe(false);
    });
  });

  describe('invalidate', () => {
    it('deletes single key', async () => {
      await service.invalidate('st1');
      expect(mocks.redis.del).toHaveBeenCalledWith('plan:studio:st1');
    });
  });

  describe('invalidateByPlan', () => {
    it('deletes keys for all studios on the plan', async () => {
      await service.invalidateByPlan('p1');
      expect(mocks.prisma.client.studio.findMany).toHaveBeenCalledWith({
        where: { planId: 'p1' },
        select: { id: true },
      });
      expect(mocks.redis.del).toHaveBeenCalledWith('plan:studio:st1', 'plan:studio:st2');
    });

    it('skips redis del when no studios match', async () => {
      (mocks.prisma.client.studio.findMany as jest.Mock).mockResolvedValueOnce([]);
      await service.invalidateByPlan('orphan');
      expect(mocks.redis.del).not.toHaveBeenCalled();
    });
  });
});
