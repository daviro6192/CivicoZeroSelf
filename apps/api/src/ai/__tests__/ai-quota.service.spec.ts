import { ForbiddenException } from '@nestjs/common';
import { AiQuotaService } from '../ai-quota.service';

const STUDIO_ID = 'st1';

function createMocks(opts: { limitFromPlan: number; override?: { newQuota: number } | null; existingUsed?: number }) {
  const tx = {
    aiUsage: {
      findUnique: jest.fn(() =>
        Promise.resolve(
          opts.existingUsed !== undefined
            ? { used: opts.existingUsed, tokensUsed: 0, limit: opts.limitFromPlan }
            : null,
        ),
      ),
      upsert: jest.fn(() =>
        Promise.resolve({ used: (opts.existingUsed ?? 0) + 1, tokensUsed: 0, limit: opts.limitFromPlan }),
      ),
    },
  };
  return {
    prisma: {
      client: {
        aiQuotaOverride: {
          findFirst: jest.fn(() => Promise.resolve(opts.override ?? null)),
        },
        aiUsage: {
          findUnique: jest.fn(() =>
            Promise.resolve(opts.existingUsed !== undefined ? { used: opts.existingUsed } : null),
          ),
        },
        $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
      },
    },
    planFeatures: {
      get: jest.fn(() =>
        Promise.resolve({
          planId: 'p',
          planName: 'Pro',
          config: {
            maxBuildings: 0,
            maxSessions: 0,
            maxStaff: 0,
            maxStorageMb: 0,
            maxCondomini: 0,
            maxUnits: 0,
            maxAssembliesPerYear: 0,
            maxMaintenancesPerMonth: 0,
            maxSuppliers: 0,
            maxCommunicationsPerMonth: 0,
            maxTemplates: 0,
            moduleFinance: false,
            moduleDelinquency: false,
            moduleAssemblies: false,
            moduleAi: true,
            moduleCommunications: false,
            moduleTicketing: false,
            moduleSmtpCustom: false,
            aiDocumentAnalysis: opts.limitFromPlan,
            aiBankParsing: opts.limitFromPlan,
            aiBalanceSummary: opts.limitFromPlan,
            aiPreventivoSummary: opts.limitFromPlan,
            aiBulkImport: opts.limitFromPlan,
            aiBalanceImport: opts.limitFromPlan,
            aiEntityExtraction: opts.limitFromPlan,
          },
        }),
      ),
    },
    tx,
  };
}

describe('AiQuotaService', () => {
  describe('resolveLimit', () => {
    it('uses plan limit when no override is active', async () => {
      const m = createMocks({ limitFromPlan: 50 });
      const service = new AiQuotaService(m.prisma as any, m.planFeatures as any);
      const limit = await service.resolveLimit(STUDIO_ID, 'document_analysis');
      expect(limit).toBe(50);
      expect(m.planFeatures.get).toHaveBeenCalledWith(STUDIO_ID);
    });

    it('honors active override', async () => {
      const m = createMocks({ limitFromPlan: 50, override: { newQuota: 200 } });
      const service = new AiQuotaService(m.prisma as any, m.planFeatures as any);
      const limit = await service.resolveLimit(STUDIO_ID, 'bank_parsing');
      expect(limit).toBe(200);
    });
  });

  describe('assertCanConsume', () => {
    it('throws AI_QUOTA_EXCEEDED when limit is zero', async () => {
      const m = createMocks({ limitFromPlan: 0 });
      const service = new AiQuotaService(m.prisma as any, m.planFeatures as any);
      await expect(service.assertCanConsume(STUDIO_ID, 'balance_summary')).rejects.toThrow(ForbiddenException);
    });

    it('throws AI_QUOTA_EXCEEDED when used >= limit', async () => {
      const m = createMocks({ limitFromPlan: 5, existingUsed: 5 });
      const service = new AiQuotaService(m.prisma as any, m.planFeatures as any);
      await expect(service.assertCanConsume(STUDIO_ID, 'document_analysis')).rejects.toThrow(ForbiddenException);
    });

    it('passes when there is remaining quota', async () => {
      const m = createMocks({ limitFromPlan: 10, existingUsed: 3 });
      const service = new AiQuotaService(m.prisma as any, m.planFeatures as any);
      await expect(service.assertCanConsume(STUDIO_ID, 'document_analysis')).resolves.toBeUndefined();
      expect(m.tx.aiUsage.upsert).not.toHaveBeenCalled();
    });
  });

  describe('consume', () => {
    it('increments usage and returns remaining', async () => {
      const m = createMocks({ limitFromPlan: 10, existingUsed: 3 });
      const service = new AiQuotaService(m.prisma as any, m.planFeatures as any);
      const snap = await service.consume(STUDIO_ID, 'document_analysis', 200);
      expect(snap.used).toBe(4);
      expect(snap.limit).toBe(10);
      expect(snap.remaining).toBe(6);
      expect(m.tx.aiUsage.upsert).toHaveBeenCalled();
    });

    it('forwards costUsd to upsert payload', async () => {
      const m = createMocks({ limitFromPlan: 10 });
      const service = new AiQuotaService(m.prisma as any, m.planFeatures as any);
      await service.consume(STUDIO_ID, 'document_analysis', 200, 0.0042);
      const upsertMock = m.tx.aiUsage.upsert as unknown as jest.Mock<unknown, [unknown]>;
      const firstCall = upsertMock.mock.calls[0];
      expect(firstCall).toBeDefined();
      const callArg = (firstCall as unknown[])[0] as {
        create: { costUsd: number };
        update: { costUsd: { increment: number } };
      };
      expect(callArg.create.costUsd).toBeCloseTo(0.0042, 6);
      expect(callArg.update.costUsd.increment).toBeCloseTo(0.0042, 6);
    });
  });

  describe('listUsage', () => {
    it('returns six operation snapshots', async () => {
      const m = createMocks({ limitFromPlan: 10, existingUsed: 2 });
      const service = new AiQuotaService(m.prisma as any, m.planFeatures as any);
      const snaps = await service.listUsage(STUDIO_ID);
      expect(snaps).toHaveLength(6);
      expect(snaps.every((s) => s.limit === 10)).toBe(true);
    });
  });
});
