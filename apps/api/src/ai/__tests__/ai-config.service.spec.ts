import { AiConfigService } from '../ai-config.service';
import { AI_CONFIG_DEFAULTS } from '../ai-config.defaults';

function makeMocks(opts: { dbRecord?: Record<string, unknown> | null; cached?: string | null }) {
  const redis = {
    get: jest.fn().mockResolvedValue(opts.cached ?? null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
  };
  const prisma = {
    client: {
      aiConfig: {
        findUnique: jest.fn().mockResolvedValue(opts.dbRecord ?? null),
        upsert: jest.fn().mockResolvedValue({
          operationType: 'balance_summary',
          systemPrompt: 'sys',
          userPrompt: 'usr',
          model: 'modelX',
          updatedById: 'u1',
          updatedAt: new Date('2026-01-01T00:00:00Z'),
        }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    },
  };
  return { redis, prisma };
}

function build(m: ReturnType<typeof makeMocks>): AiConfigService {
  return new AiConfigService(m.prisma as never, m.redis as never);
}

describe('AiConfigService', () => {
  describe('get', () => {
    it('returns cached value if present', async () => {
      const cached = JSON.stringify({ systemPrompt: 'cached-sys', userPromptInstruction: 'cached-usr', model: 'cm' });
      const m = makeMocks({ cached });
      const svc = build(m);
      const cfg = await svc.get('balance_summary');
      expect(cfg.systemPrompt).toBe('cached-sys');
      expect(m.prisma.client.aiConfig.findUnique).not.toHaveBeenCalled();
    });

    it('returns DB record when no cache', async () => {
      const m = makeMocks({
        cached: null,
        dbRecord: {
          systemPrompt: 'db-sys',
          userPrompt: 'db-usr',
          model: 'db-model',
          updatedById: 'u1',
          updatedAt: new Date(),
        },
      });
      const svc = build(m);
      const cfg = await svc.get('bulk_import');
      expect(cfg).toEqual({ systemPrompt: 'db-sys', userPromptInstruction: 'db-usr', model: 'db-model' });
      expect(m.redis.set).toHaveBeenCalled();
    });

    it('falls back to default when DB empty', async () => {
      const m = makeMocks({ cached: null, dbRecord: null });
      const svc = build(m);
      const cfg = await svc.get('balance_import');
      expect(cfg.systemPrompt).toBe(AI_CONFIG_DEFAULTS.balance_import.systemPrompt);
      expect(cfg.userPromptInstruction).toBe(AI_CONFIG_DEFAULTS.balance_import.userPromptInstruction);
    });

    it('survives cache read failure and falls back to DB/default', async () => {
      const m = makeMocks({ cached: null, dbRecord: null });
      m.redis.get.mockRejectedValueOnce(new Error('boom'));
      const svc = build(m);
      const cfg = await svc.get('document_analysis');
      expect(cfg.systemPrompt).toBe(AI_CONFIG_DEFAULTS.document_analysis.systemPrompt);
    });
  });

  describe('getDetail', () => {
    it('marks isDefault true when no DB record', async () => {
      const m = makeMocks({ dbRecord: null });
      const svc = build(m);
      const detail = await svc.getDetail('bank_parsing');
      expect(detail.isDefault).toBe(true);
      expect(detail.updatedById).toBeNull();
    });

    it('returns DB record with isDefault false', async () => {
      const m = makeMocks({
        dbRecord: {
          systemPrompt: 's',
          userPrompt: 'u',
          model: 'm',
          updatedById: 'user-1',
          updatedAt: new Date('2026-05-22T10:00:00Z'),
        },
      });
      const svc = build(m);
      const detail = await svc.getDetail('preventivo_summary');
      expect(detail.isDefault).toBe(false);
      expect(detail.updatedById).toBe('user-1');
    });
  });

  describe('listAll', () => {
    it('returns one entry per operation type', async () => {
      const m = makeMocks({ dbRecord: null });
      const svc = build(m);
      const all = await svc.listAll();
      expect(all).toHaveLength(Object.keys(AI_CONFIG_DEFAULTS).length);
      expect(all.every((c) => c.isDefault)).toBe(true);
    });
  });

  describe('upsert', () => {
    it('invalidates cache after upsert', async () => {
      const m = makeMocks({});
      const svc = build(m);
      await svc.upsert('balance_summary', { systemPrompt: 'sys', userPromptInstruction: 'usr', model: 'modelX' }, 'u1');
      expect(m.prisma.client.aiConfig.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { operationType: 'balance_summary' },
        }),
      );
      expect(m.redis.del).toHaveBeenCalled();
    });
  });

  describe('reset', () => {
    it('deletes record and returns default', async () => {
      const m = makeMocks({ dbRecord: null });
      const svc = build(m);
      const detail = await svc.reset('bulk_import');
      expect(m.prisma.client.aiConfig.deleteMany).toHaveBeenCalled();
      expect(detail.isDefault).toBe(true);
      expect(detail.systemPrompt).toBe(AI_CONFIG_DEFAULTS.bulk_import.systemPrompt);
    });
  });
});
