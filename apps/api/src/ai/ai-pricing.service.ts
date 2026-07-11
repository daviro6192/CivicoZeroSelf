import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.module';

interface ModelRates {
  input: number;
  output: number;
}

interface OpenRouterModel {
  id: string;
  pricing?: {
    prompt?: string;
    completion?: string;
  };
}

interface OpenRouterModelsResponse {
  data?: OpenRouterModel[];
}

const CACHE_KEY = 'ai:pricing:openrouter';
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;
const FETCH_TIMEOUT_MS = 10_000;
const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';

@Injectable()
export class AiPricingService {
  private readonly logger = new Logger(AiPricingService.name);
  private readonly baseUrl: string;
  private inMemory: Record<string, ModelRates> | null = null;

  constructor(
    config: ConfigService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {
    this.baseUrl = config.get<string>('OPENROUTER_BASE_URL') ?? DEFAULT_BASE_URL;
  }

  async getCostUsd(modelUsed: string, tokensIn: number, tokensOut: number): Promise<number> {
    if (!modelUsed || (tokensIn === 0 && tokensOut === 0)) {
      return 0;
    }
    const rates = await this.lookup(modelUsed);
    if (!rates) {
      return 0;
    }
    return tokensIn * rates.input + tokensOut * rates.output;
  }

  async refresh(): Promise<void> {
    const fresh = await this.fetchFromOpenRouter();
    if (fresh) {
      await this.redis.set(CACHE_KEY, JSON.stringify(fresh), 'EX', CACHE_TTL_SECONDS);
      this.inMemory = fresh;
    }
  }

  private async lookup(modelUsed: string): Promise<ModelRates | null> {
    const map = await this.getMap();
    if (!map) {
      return null;
    }
    const direct = map[modelUsed];
    if (direct) {
      return direct;
    }
    const stripped = map[modelUsed.replace(/:.*/, '')];
    return stripped ?? null;
  }

  private async getMap(): Promise<Record<string, ModelRates> | null> {
    if (this.inMemory) {
      return this.inMemory;
    }
    const cached = await this.redis.get(CACHE_KEY).catch(() => null);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as Record<string, ModelRates>;
        this.inMemory = parsed;
        return parsed;
      } catch {
        // fall through to refresh
      }
    }
    const fresh = await this.fetchFromOpenRouter();
    if (!fresh) {
      return null;
    }
    await this.redis.set(CACHE_KEY, JSON.stringify(fresh), 'EX', CACHE_TTL_SECONDS).catch(() => null);
    this.inMemory = fresh;
    return fresh;
  }

  private async fetchFromOpenRouter(): Promise<Record<string, ModelRates> | null> {
    try {
      const res = await fetch(`${this.baseUrl}/models`, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) {
        this.logger.warn(`OpenRouter /models fetch failed: ${String(res.status)}`);
        return null;
      }
      const body = (await res.json()) as OpenRouterModelsResponse;
      return parseModelsResponse(body);
    } catch (err) {
      this.logger.warn(`OpenRouter /models fetch error: ${err instanceof Error ? err.message : 'unknown'}`);
      return null;
    }
  }
}

function parseModelsResponse(body: OpenRouterModelsResponse): Record<string, ModelRates> {
  const map: Record<string, ModelRates> = {};
  for (const m of body.data ?? []) {
    const input = parseFloat(m.pricing?.prompt ?? '');
    const output = parseFloat(m.pricing?.completion ?? '');
    if (!Number.isFinite(input) || !Number.isFinite(output)) {
      continue;
    }
    map[m.id] = { input, output };
  }
  return map;
}
