import { ForbiddenException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import Redis from 'ioredis';
import type { StudioPlanFeaturesDto, PlanModule } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';

export type PlanCountLimit =
  | 'maxBuildings'
  | 'maxStaff'
  | 'maxCondomini'
  | 'maxUnits'
  | 'maxAssembliesPerYear'
  | 'maxMaintenancesPerMonth'
  | 'maxSuppliers'
  | 'maxCommunicationsPerMonth'
  | 'maxTemplates';

const CACHE_KEY = (studioId: string): string => `plan:studio:${studioId}`;
const CACHE_TTL_SECONDS = 300;

@Injectable()
export class PlanFeaturesService {
  private readonly logger = new Logger(PlanFeaturesService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async get(studioId: string): Promise<StudioPlanFeaturesDto> {
    const key = CACHE_KEY(studioId);
    const cached = await this.redis.get(key);
    if (cached) {
      const parsed = this.safeParse(cached, key);
      if (parsed !== undefined) {
        return parsed;
      }
    }
    const fresh = await this.fetchFromDb(studioId);
    await this.redis.set(key, JSON.stringify(fresh), 'EX', CACHE_TTL_SECONDS);
    return fresh;
  }

  async hasModule(studioId: string, mod: PlanModule): Promise<boolean> {
    const features = await this.get(studioId);
    return features.config[mod];
  }

  async getLimit(studioId: string, key: PlanCountLimit): Promise<number> {
    const features = await this.get(studioId);
    return features.config[key];
  }

  async assertLimit(studioId: string, key: PlanCountLimit, currentCount: number): Promise<void> {
    const limit = await this.getLimit(studioId, key);
    if (currentCount >= limit) {
      throw new ForbiddenException('PLAN_LIMIT_REACHED');
    }
  }

  async invalidate(studioId: string): Promise<void> {
    await this.redis.del(CACHE_KEY(studioId));
    this.logger.debug(`plan cache invalidated: studio=${studioId}`);
  }

  async invalidateByPlan(planId: string): Promise<void> {
    const studios = await this.prisma.client.studio.findMany({
      where: { planId },
      select: { id: true },
    });
    if (studios.length === 0) {
      return;
    }
    const keys = studios.map((s) => CACHE_KEY(s.id));
    await this.redis.del(...keys);
    this.logger.debug(`plan cache invalidated for plan=${planId}, studios=${String(studios.length)}`);
  }

  private async fetchFromDb(studioId: string): Promise<StudioPlanFeaturesDto> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      include: { plan: true },
    });
    if (!studio) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const p = studio.plan;
    return {
      planId: p.id,
      planName: p.name,
      config: {
        maxBuildings: p.maxBuildings,
        maxSessions: p.maxSessions,
        maxStaff: p.maxStaff,
        maxStorageMb: p.maxStorageMb,
        maxCondomini: p.maxCondomini,
        maxUnits: p.maxUnits,
        maxAssembliesPerYear: p.maxAssembliesPerYear,
        maxMaintenancesPerMonth: p.maxMaintenancesPerMonth,
        maxSuppliers: p.maxSuppliers,
        maxCommunicationsPerMonth: p.maxCommunicationsPerMonth,
        maxTemplates: p.maxTemplates,
        moduleFinance: p.moduleFinance,
        moduleDelinquency: p.moduleDelinquency,
        moduleAssemblies: p.moduleAssemblies,
        moduleAi: p.moduleAi,
        moduleCommunications: p.moduleCommunications,
        moduleTicketing: p.moduleTicketing,
        moduleSmtpCustom: p.moduleSmtpCustom,
        aiDocumentAnalysis: p.aiDocumentAnalysis,
        aiBankParsing: p.aiBankParsing,
        aiBalanceSummary: p.aiBalanceSummary,
        aiPreventivoSummary: p.aiPreventivoSummary,
        aiBulkImport: p.aiBulkImport,
        aiBalanceImport: p.aiBalanceImport,
        aiEntityExtraction: p.aiEntityExtraction,
      },
    };
  }

  private safeParse(raw: string, key: string): StudioPlanFeaturesDto | undefined {
    try {
      return JSON.parse(raw) as StudioPlanFeaturesDto;
    } catch {
      this.logger.warn(`corrupted plan cache: ${key}`);
      void this.redis.del(key);
      return undefined;
    }
  }
}
