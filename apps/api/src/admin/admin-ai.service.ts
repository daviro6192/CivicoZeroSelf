import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AdminAiUsageDto,
  AiQueueStatsDto,
  AiQueueJobDto,
  AiQuotaOverrideDto,
  AiQuotaOverrideResponseDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

function currentMonth(): string {
  const now = new Date();
  return `${String(now.getFullYear())}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function mapAiStatus(status: string): keyof AiQueueStatsDto | null {
  if (status === 'pending') {
    return 'queued';
  }
  if (status === 'processing' || status === 'completed' || status === 'failed') {
    return status;
  }
  if (status === 'dead' || status === 'dead_letter') {
    return 'dead';
  }
  return null;
}

@Injectable()
export class AdminAiService {
  constructor(private readonly prisma: PrismaService) {}

  async listAiUsage(month?: string): Promise<AdminAiUsageDto[]> {
    const targetMonth = month ?? currentMonth();
    const studios = await this.prisma.client.studio.findMany({
      include: {
        plan: { select: { name: true } },
        aiUsages: { where: { month: targetMonth } },
      },
      orderBy: { name: 'asc' },
    });
    return studios.map((s) => {
      const dto = new AdminAiUsageDto();
      dto.studioId = s.id;
      dto.studioName = s.name;
      dto.plan = s.plan.name;
      dto.operationsUsed = s.aiUsages.reduce((sum, u) => sum + u.used, 0);
      dto.quota = s.aiUsages.reduce((sum, u) => sum + u.limit, 0);
      dto.tokensConsumed = s.aiUsages.reduce((sum, u) => sum + u.tokensUsed, 0);
      dto.costUsd = s.aiUsages.reduce((sum, u) => sum + u.costUsd, 0);
      return dto;
    });
  }

  async getAiQueueStats(): Promise<AiQueueStatsDto> {
    const counts = await this.prisma.client.aiJob.groupBy({
      by: ['status'],
      _count: true,
    });
    const stats: AiQueueStatsDto = { queued: 0, processing: 0, completed: 0, failed: 0, dead: 0 };
    for (const row of counts) {
      const key = mapAiStatus(row.status);
      if (key) {
        stats[key] += row._count;
      }
    }
    return stats;
  }

  async listAiQueueJobs(limit = 20): Promise<AiQueueJobDto[]> {
    const jobs = await this.prisma.client.aiJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return jobs.map((j) => {
      const dto = new AiQueueJobDto();
      dto.id = j.id;
      dto.operationType = j.operationType;
      dto.status = j.status;
      dto.createdAt = j.createdAt.toISOString();
      dto.completedAt = j.completedAt?.toISOString();
      dto.error = j.error ?? undefined;
      if (j.completedAt) {
        dto.durationMs = j.completedAt.getTime() - j.createdAt.getTime();
      }
      return dto;
    });
  }

  async createAiQuotaOverride(
    studioId: string,
    dto: AiQuotaOverrideDto,
    createdById: string,
  ): Promise<AiQuotaOverrideResponseDto> {
    const studio = await this.prisma.client.studio.findUnique({ where: { id: studioId } });
    if (!studio) {
      throw new NotFoundException('STUDIO_NOT_FOUND');
    }
    const effectiveFrom = dto.effectiveFrom ? new Date(dto.effectiveFrom) : new Date();
    const created = await this.prisma.client.aiQuotaOverride.create({
      data: {
        studioId,
        operationType: dto.operationType,
        newQuota: dto.newQuota,
        reason: dto.reason ?? null,
        effectiveFrom,
        createdById,
      },
    });
    const result = new AiQuotaOverrideResponseDto();
    result.id = created.id;
    result.studioId = created.studioId;
    result.operationType = created.operationType;
    result.newQuota = created.newQuota;
    result.effectiveFrom = created.effectiveFrom.toISOString();
    result.createdAt = created.createdAt.toISOString();
    return result;
  }
}
