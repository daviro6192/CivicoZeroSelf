import { Injectable, NotFoundException } from '@nestjs/common';
import { AiOperationType, BalanceSheetType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AiPipelineService, AiJobView } from './ai-pipeline.service';
import { AI_DISCLAIMER } from './ai-mime';

interface SummaryParams {
  buildingId: string;
  balanceSheetId: string;
  force?: boolean;
}

@Injectable()
export class AiBalanceSummaryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pipeline: AiPipelineService,
  ) {}

  async submitBalanceSummary(studioId: string, params: SummaryParams): Promise<AiJobView> {
    return this.submit(studioId, 'balance_summary', 'consuntivo', params);
  }

  async submitPreventivoSummary(studioId: string, params: SummaryParams): Promise<AiJobView> {
    return this.submit(studioId, 'preventivo_summary', 'preventivo', params);
  }

  private async submit(
    studioId: string,
    operationType: AiOperationType,
    expectedType: BalanceSheetType,
    params: SummaryParams,
  ): Promise<AiJobView> {
    const bs = await this.prisma.client.balanceSheet.findUnique({
      where: { id: params.balanceSheetId },
      include: { lines: true, building: { select: { studioId: true } } },
    });
    if (!bs || bs.building.studioId !== studioId || bs.buildingId !== params.buildingId || bs.type !== expectedType) {
      throw new NotFoundException('BALANCE_SHEET_NOT_FOUND');
    }

    if (!params.force && bs.aiSummary) {
      const cached = await this.prisma.client.aiJob.create({
        data: {
          studioId,
          operationType,
          status: 'completed',
          progress: 100,
          requestPayload: { balanceSheetId: bs.id, cached: true } as Prisma.InputJsonValue,
          result: {
            content: bs.aiSummary,
            disclaimer: AI_DISCLAIMER,
            warnings: [],
            cached: true,
          } as Prisma.InputJsonValue,
          tokensUsed: 0,
          costUsd: 0,
          completedAt: bs.aiSummaryGeneratedAt ?? new Date(),
        },
      });
      return {
        jobId: cached.id,
        status: cached.status,
        progress: cached.progress,
        step: cached.step,
        operationType: cached.operationType,
        result: cached.result,
        error: cached.error,
        createdAt: cached.createdAt,
        completedAt: cached.completedAt,
      };
    }

    const payload = {
      balanceSheetId: bs.id,
      year: bs.year,
      type: bs.type,
      total: Number(bs.total),
      lines: bs.lines.map((l) => ({
        category: l.category,
        amount: Number(l.amount),
        notes: l.notes ?? null,
      })),
    };
    return this.pipeline.enqueue(studioId, operationType, payload as unknown as Prisma.InputJsonValue);
  }
}
