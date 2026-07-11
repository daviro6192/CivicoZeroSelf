import { Inject, Injectable, Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import { AiOperationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';
import { AI_CONFIG_DEFAULTS, type AiConfigData, getDefaultConfig } from './ai-config.defaults';

interface AiConfigRecord {
  id: string;
  operationType: AiOperationType;
  systemPrompt: string;
  userPrompt: string;
  model: string;
  updatedById: string | null;
  updatedAt: Date;
}

export interface AiConfigDetail extends AiConfigData {
  operationType: AiOperationType;
  updatedById: string | null;
  updatedAt: string | null;
  isDefault: boolean;
}

const CACHE_KEY_PREFIX = 'ai:config:';
const CACHE_TTL_SECONDS = 5 * 60;

function cacheKey(operationType: AiOperationType): string {
  return `${CACHE_KEY_PREFIX}${operationType}`;
}

function toData(record: AiConfigRecord): AiConfigData {
  return {
    systemPrompt: record.systemPrompt,
    userPromptInstruction: record.userPrompt,
    model: record.model,
  };
}

@Injectable()
export class AiConfigService {
  private readonly logger = new Logger(AiConfigService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async get(operationType: AiOperationType): Promise<AiConfigData> {
    const cached = await this.readCache(operationType);
    if (cached) {
      return cached;
    }
    const record = (await this.prisma.client.aiConfig.findUnique({
      where: { operationType },
    })) as AiConfigRecord | null;
    const data = record ? toData(record) : getDefaultConfig(operationType);
    await this.writeCache(operationType, data);
    return data;
  }

  async getDetail(operationType: AiOperationType): Promise<AiConfigDetail> {
    const record = (await this.prisma.client.aiConfig.findUnique({
      where: { operationType },
    })) as AiConfigRecord | null;
    if (record) {
      return {
        operationType,
        systemPrompt: record.systemPrompt,
        userPromptInstruction: record.userPrompt,
        model: record.model,
        updatedById: record.updatedById,
        updatedAt: record.updatedAt.toISOString(),
        isDefault: false,
      };
    }
    const def = getDefaultConfig(operationType);
    return {
      operationType,
      systemPrompt: def.systemPrompt,
      userPromptInstruction: def.userPromptInstruction,
      model: def.model,
      updatedById: null,
      updatedAt: null,
      isDefault: true,
    };
  }

  async listAll(): Promise<AiConfigDetail[]> {
    const operationTypes = Object.keys(AI_CONFIG_DEFAULTS) as AiOperationType[];
    return Promise.all(operationTypes.map((op) => this.getDetail(op)));
  }

  async upsert(operationType: AiOperationType, input: AiConfigData, userId: string): Promise<AiConfigDetail> {
    const record = (await this.prisma.client.aiConfig.upsert({
      where: { operationType },
      create: {
        operationType,
        systemPrompt: input.systemPrompt,
        userPrompt: input.userPromptInstruction,
        model: input.model,
        updatedById: userId,
      },
      update: {
        systemPrompt: input.systemPrompt,
        userPrompt: input.userPromptInstruction,
        model: input.model,
        updatedById: userId,
      },
    })) as AiConfigRecord;
    await this.invalidate(operationType);
    return {
      operationType,
      systemPrompt: record.systemPrompt,
      userPromptInstruction: record.userPrompt,
      model: record.model,
      updatedById: record.updatedById,
      updatedAt: record.updatedAt.toISOString(),
      isDefault: false,
    };
  }

  async reset(operationType: AiOperationType): Promise<AiConfigDetail> {
    await this.prisma.client.aiConfig.deleteMany({ where: { operationType } });
    await this.invalidate(operationType);
    return this.getDetail(operationType);
  }

  private async readCache(operationType: AiOperationType): Promise<AiConfigData | null> {
    try {
      const raw = await this.redis.get(cacheKey(operationType));
      if (!raw) {
        return null;
      }
      return JSON.parse(raw) as AiConfigData;
    } catch (err) {
      this.logger.warn(`Cache read failed for ${operationType}: ${String(err)}`);
      return null;
    }
  }

  private async writeCache(operationType: AiOperationType, data: AiConfigData): Promise<void> {
    try {
      await this.redis.set(cacheKey(operationType), JSON.stringify(data), 'EX', CACHE_TTL_SECONDS);
    } catch (err) {
      this.logger.warn(`Cache write failed for ${operationType}: ${String(err)}`);
    }
  }

  private async invalidate(operationType: AiOperationType): Promise<void> {
    try {
      await this.redis.del(cacheKey(operationType));
    } catch (err) {
      this.logger.warn(`Cache invalidate failed for ${operationType}: ${String(err)}`);
    }
  }
}
