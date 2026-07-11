import { NotFoundException } from '@nestjs/common';
import { AiBalanceSummaryService } from '../ai-balance-summary.service';

const STUDIO_ID = '00000000-0000-0000-0000-000000000001';
const OTHER_STUDIO = '00000000-0000-0000-0000-000000000099';
const BUILDING_ID = '22222222-2222-2222-2222-222222222222';
const BALANCE_ID = '33333333-3333-3333-3333-333333333333';
const JOB_ID = '11111111-1111-1111-1111-111111111111';

interface BsOverrides {
  type?: 'consuntivo' | 'preventivo';
  studioId?: string;
  buildingId?: string;
  aiSummary?: string | null;
  aiSummaryGeneratedAt?: Date | null;
}

function makeBalanceSheet(overrides: BsOverrides = {}): Record<string, unknown> {
  return {
    id: BALANCE_ID,
    buildingId: overrides.buildingId ?? BUILDING_ID,
    year: 2025,
    type: overrides.type ?? 'consuntivo',
    total: 12000,
    aiSummary: overrides.aiSummary ?? null,
    aiSummaryGeneratedAt: overrides.aiSummaryGeneratedAt ?? null,
    lines: [
      { category: 'pulizie', amount: 5000, notes: null },
      { category: 'manutenzione', amount: 7000, notes: 'caldaia' },
    ],
    building: { studioId: overrides.studioId ?? STUDIO_ID },
  };
}

function buildService(opts: { bs?: Record<string, unknown> | null; pipelineView?: Record<string, unknown> } = {}): {
  service: AiBalanceSummaryService;
  prisma: {
    client: {
      balanceSheet: { findUnique: jest.Mock };
      aiJob: { create: jest.Mock };
    };
  };
  pipeline: { enqueue: jest.Mock };
} {
  const prisma = {
    client: {
      balanceSheet: {
        findUnique: jest.fn(() => Promise.resolve(opts.bs ?? null)),
      },
      aiJob: {
        create: jest.fn((args: { data: Record<string, unknown> }) =>
          Promise.resolve({
            id: JOB_ID,
            status: args.data.status,
            progress: args.data.progress,
            step: null,
            operationType: args.data.operationType,
            result: args.data.result,
            error: null,
            createdAt: new Date('2026-04-27T10:00:00Z'),
            completedAt: args.data.completedAt,
          }),
        ),
      },
    },
  };
  const pipeline = {
    enqueue: jest.fn(() =>
      Promise.resolve(
        opts.pipelineView ?? {
          jobId: JOB_ID,
          status: 'queued',
          progress: 0,
          step: null,
          operationType: 'balance_summary',
          result: null,
          error: null,
          createdAt: new Date('2026-04-27T10:00:00Z'),
          completedAt: null,
        },
      ),
    ),
  };
  const service = new AiBalanceSummaryService(prisma as never, pipeline as never);
  return { service, prisma, pipeline };
}

describe('AiBalanceSummaryService', () => {
  describe('submitBalanceSummary', () => {
    it('throws NotFound when balance sheet does not exist', async () => {
      const { service } = buildService({ bs: null });
      await expect(
        service.submitBalanceSummary(STUDIO_ID, { buildingId: BUILDING_ID, balanceSheetId: BALANCE_ID }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFound when studio does not own the building', async () => {
      const { service } = buildService({ bs: makeBalanceSheet({ studioId: OTHER_STUDIO }) });
      await expect(
        service.submitBalanceSummary(STUDIO_ID, { buildingId: BUILDING_ID, balanceSheetId: BALANCE_ID }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFound when balance sheet type is preventivo', async () => {
      const { service } = buildService({ bs: makeBalanceSheet({ type: 'preventivo' }) });
      await expect(
        service.submitBalanceSummary(STUDIO_ID, { buildingId: BUILDING_ID, balanceSheetId: BALANCE_ID }),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns cached job when aiSummary exists and force is false', async () => {
      const { service, prisma, pipeline } = buildService({
        bs: makeBalanceSheet({
          aiSummary: 'sintesi salvata',
          aiSummaryGeneratedAt: new Date('2026-04-26T09:00:00Z'),
        }),
      });
      const view = await service.submitBalanceSummary(STUDIO_ID, {
        buildingId: BUILDING_ID,
        balanceSheetId: BALANCE_ID,
      });
      expect(pipeline.enqueue).not.toHaveBeenCalled();
      expect(prisma.client.aiJob.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            studioId: STUDIO_ID,
            operationType: 'balance_summary',
            status: 'completed',
            progress: 100,
            tokensUsed: 0,
            costUsd: 0,
          }),
        }),
      );
      expect(view.status).toBe('completed');
    });

    it('enqueues a new job when force is true even if cache exists', async () => {
      const { service, pipeline } = buildService({
        bs: makeBalanceSheet({ aiSummary: 'vecchia sintesi' }),
      });
      await service.submitBalanceSummary(STUDIO_ID, {
        buildingId: BUILDING_ID,
        balanceSheetId: BALANCE_ID,
        force: true,
      });
      expect(pipeline.enqueue).toHaveBeenCalledWith(
        STUDIO_ID,
        'balance_summary',
        expect.objectContaining({ balanceSheetId: BALANCE_ID, year: 2025, type: 'consuntivo' }),
      );
    });

    it('enqueues with structured payload when no cache present', async () => {
      const { service, pipeline } = buildService({ bs: makeBalanceSheet() });
      await service.submitBalanceSummary(STUDIO_ID, { buildingId: BUILDING_ID, balanceSheetId: BALANCE_ID });
      expect(pipeline.enqueue).toHaveBeenCalledWith(
        STUDIO_ID,
        'balance_summary',
        expect.objectContaining({
          balanceSheetId: BALANCE_ID,
          total: 12000,
          lines: expect.arrayContaining([expect.objectContaining({ category: 'pulizie', amount: 5000 })]),
        }),
      );
    });
  });

  describe('submitPreventivoSummary', () => {
    it('throws NotFound when type is consuntivo', async () => {
      const { service } = buildService({ bs: makeBalanceSheet({ type: 'consuntivo' }) });
      await expect(
        service.submitPreventivoSummary(STUDIO_ID, { buildingId: BUILDING_ID, balanceSheetId: BALANCE_ID }),
      ).rejects.toThrow(NotFoundException);
    });

    it('enqueues preventivo_summary when type is preventivo', async () => {
      const { service, pipeline } = buildService({ bs: makeBalanceSheet({ type: 'preventivo' }) });
      await service.submitPreventivoSummary(STUDIO_ID, { buildingId: BUILDING_ID, balanceSheetId: BALANCE_ID });
      expect(pipeline.enqueue).toHaveBeenCalledWith(STUDIO_ID, 'preventivo_summary', expect.any(Object));
    });
  });
});
