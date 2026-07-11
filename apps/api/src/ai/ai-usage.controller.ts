import { Controller, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ControllerDefine, AiUsageResponseDto } from '@civicozero/shared';
import { AiQuotaService } from './ai-quota.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/types';

function currentMonth(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${String(year)}-${month}`;
}

@Controller('studio')
export class AiUsageController {
  constructor(
    private readonly aiQuota: AiQuotaService,
    private readonly prisma: PrismaService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: 'ai-usage',
    summary: 'get current ai quota usage for the authenticated studio',
    roles: ['admin', 'staff'],
    response: AiUsageResponseDto,
  })
  async getAiUsage(@Req() req: Request): Promise<AiUsageResponseDto> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    const month = currentMonth();
    const snapshots = await this.aiQuota.listUsage(user.studioId);
    const usagesWithTokens = await this.prisma.client.aiUsage.findMany({
      where: { studioId: user.studioId, month },
      select: { operationType: true, tokensUsed: true, costUsd: true },
    });
    const tokensByOp = new Map(usagesWithTokens.map((u) => [u.operationType, u.tokensUsed]));
    const costByOp = new Map(usagesWithTokens.map((u) => [u.operationType, u.costUsd]));

    const operations = snapshots.map((s) => ({
      operationType: s.operationType,
      used: s.used,
      limit: s.limit,
      tokensUsed: tokensByOp.get(s.operationType) ?? 0,
      remaining: s.remaining,
    }));
    const totalTokens = operations.reduce((sum, o) => sum + o.tokensUsed, 0);
    const estimatedCost = Array.from(costByOp.values()).reduce((sum, c) => sum + c, 0);

    return {
      studioId: user.studioId,
      month,
      operations,
      totalTokens,
      estimatedCost,
    } as unknown as AiUsageResponseDto;
  }
}
