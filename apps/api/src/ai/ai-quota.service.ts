import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { AiOperationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';

const QUOTA_KEY_BY_OPERATION: Record<
  AiOperationType,
  | 'aiDocumentAnalysis'
  | 'aiBankParsing'
  | 'aiBalanceSummary'
  | 'aiPreventivoSummary'
  | 'aiBulkImport'
  | 'aiBalanceImport'
  | 'aiEntityExtraction'
> = {
  document_analysis: 'aiDocumentAnalysis',
  bank_parsing: 'aiBankParsing',
  balance_summary: 'aiBalanceSummary',
  preventivo_summary: 'aiPreventivoSummary',
  bulk_import: 'aiBulkImport',
  balance_import: 'aiBalanceImport',
  entity_extraction: 'aiEntityExtraction',
};

export interface AiQuotaSnapshot {
  operationType: AiOperationType;
  used: number;
  limit: number;
  remaining: number;
}

@Injectable()
export class AiQuotaService {
  private readonly logger = new Logger(AiQuotaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  private currentMonth(now: Date = new Date()): string {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${String(year)}-${month}`;
  }

  async resolveLimit(studioId: string, operationType: AiOperationType): Promise<number> {
    const override = await this.prisma.client.aiQuotaOverride.findFirst({
      where: { studioId, operationType, effectiveFrom: { lte: new Date() } },
      orderBy: { effectiveFrom: 'desc' },
    });
    if (override) {
      return override.newQuota;
    }
    const features = await this.planFeatures.get(studioId);
    return features.config[QUOTA_KEY_BY_OPERATION[operationType]];
  }

  async getUsage(studioId: string, operationType: AiOperationType): Promise<AiQuotaSnapshot> {
    const month = this.currentMonth();
    const limit = await this.resolveLimit(studioId, operationType);
    const usage = await this.prisma.client.aiUsage.findUnique({
      where: { studioId_month_operationType: { studioId, month, operationType } },
      select: { used: true },
    });
    const used = usage?.used ?? 0;
    return { operationType, used, limit, remaining: Math.max(0, limit - used) };
  }

  async listUsage(studioId: string): Promise<AiQuotaSnapshot[]> {
    const operations: AiOperationType[] = [
      'document_analysis',
      'bank_parsing',
      'balance_summary',
      'preventivo_summary',
      'bulk_import',
      'entity_extraction',
    ];
    return Promise.all(operations.map((op) => this.getUsage(studioId, op)));
  }

  async assertCanConsume(studioId: string, operationType: AiOperationType): Promise<void> {
    const limit = await this.resolveLimit(studioId, operationType);
    if (limit <= 0) {
      throw new ForbiddenException('AI_QUOTA_EXCEEDED');
    }
    const month = this.currentMonth();
    const usage = await this.prisma.client.aiUsage.findUnique({
      where: { studioId_month_operationType: { studioId, month, operationType } },
      select: { used: true },
    });
    if ((usage?.used ?? 0) >= limit) {
      throw new ForbiddenException('AI_QUOTA_EXCEEDED');
    }
  }

  async consume(
    studioId: string,
    operationType: AiOperationType,
    tokensUsed = 0,
    costUsd = 0,
  ): Promise<AiQuotaSnapshot> {
    const month = this.currentMonth();
    const limit = await this.resolveLimit(studioId, operationType);
    return this.prisma.client.$transaction(async (tx) => {
      const updated = await tx.aiUsage.upsert({
        where: { studioId_month_operationType: { studioId, month, operationType } },
        create: { studioId, month, operationType, used: 1, limit, tokensUsed, costUsd },
        update: {
          used: { increment: 1 },
          tokensUsed: { increment: tokensUsed },
          costUsd: { increment: costUsd },
          limit,
        },
      });
      return {
        operationType,
        used: updated.used,
        limit,
        remaining: Math.max(0, limit - updated.used),
      };
    });
  }
}
