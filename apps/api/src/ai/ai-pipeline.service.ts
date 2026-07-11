import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { AiOperationType, Prisma } from '@prisma/client';
import { Queue, Worker, Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { AiQuotaService } from './ai-quota.service';
import { OpenRouterClient } from './openrouter.client';
import { AiAnonymizerService } from './ai-anonymizer.service';
import { AiPricingService } from './ai-pricing.service';
import { type EntityExtractionType } from './ai-entity-extraction.helpers';
import { AiConfigService } from './ai-config.service';
import { buildOpMessages, serializeOpPayload } from './ai-pipeline-dispatch';
import { completeJob, parseOperationResult, persistDerivedRecord } from './ai-pipeline-helpers';

interface AiJobData {
  jobId: string;
  studioId: string;
  operationType: AiOperationType;
  payload: Prisma.JsonValue;
}

export interface AiJobView {
  jobId: string;
  status: string;
  progress: number;
  step: string | null;
  operationType: AiOperationType;
  result: Prisma.JsonValue | null;
  error: string | null;
  createdAt: Date;
  completedAt: Date | null;
}

interface AiJobRecord {
  id: string;
  status: string;
  progress: number;
  step: string | null;
  operationType: AiOperationType;
  result: Prisma.JsonValue | null;
  error: string | null;
  createdAt: Date;
  completedAt: Date | null;
}

const QUEUE_NAME = 'ai';
const ATTEMPTS = 3;
const BACKOFF_DELAY_MS = 5000;
const WORKER_CONCURRENCY = 3;
const RATE_LIMIT_PER_SEC = 5;
const MAX_CONCURRENT_PER_STUDIO = 3;

function parseRedisUrl(url: string): { host: string; port: number } {
  const parsed = new URL(url);
  return { host: parsed.hostname, port: parseInt(parsed.port || '6379', 10) };
}

@Injectable()
export class AiPipelineService implements OnModuleDestroy {
  private readonly logger = new Logger(AiPipelineService.name);
  private readonly queue: Queue<AiJobData>;
  private readonly worker: Worker<AiJobData>;

  @Inject(AiPricingService)
  private readonly pricing!: AiPricingService;

  @Inject(AiConfigService)
  private readonly aiConfig!: AiConfigService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiQuota: AiQuotaService,
    private readonly openRouter: OpenRouterClient,
    private readonly anonymizer: AiAnonymizerService,
  ) {
    const connection = parseRedisUrl(process.env.REDIS_URL ?? 'redis://localhost:6379');

    this.queue = new Queue<AiJobData>(QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        attempts: ATTEMPTS,
        backoff: { type: 'exponential', delay: BACKOFF_DELAY_MS },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 5000 },
      },
    });

    this.worker = new Worker<AiJobData>(
      QUEUE_NAME,
      async (job: Job<AiJobData>) => {
        await this.processJob(job);
      },
      {
        connection,
        concurrency: WORKER_CONCURRENCY,
        limiter: { max: RATE_LIMIT_PER_SEC, duration: 1000 },
      },
    );

    this.worker.on('failed', (job, err) => {
      this.logger.error(`AI job ${job?.id ?? 'unknown'} failed: ${err.message}`);
      void this.onJobFailed(job, err);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
  }

  async submitAnalyzeDocument(
    studioId: string,
    payload: { content: string; warnings?: string[]; filename?: string; images?: string[] },
  ): Promise<AiJobView> {
    return this.enqueue(studioId, 'document_analysis', payload as unknown as Prisma.InputJsonValue);
  }

  async submitBalanceImport(
    studioId: string,
    payload: { buildingId: string; images: string[]; warnings?: string[]; filename?: string },
  ): Promise<AiJobView> {
    return this.enqueue(studioId, 'balance_import', payload as unknown as Prisma.InputJsonValue);
  }

  async submitEntityExtraction(
    studioId: string,
    payload: { documentId: string; entityType: EntityExtractionType; content: string; warnings?: string[] },
  ): Promise<AiJobView> {
    return this.enqueue(studioId, 'entity_extraction', payload as unknown as Prisma.InputJsonValue);
  }

  async getJob(jobId: string, studioId: string): Promise<AiJobView> {
    const job = await this.prisma.client.aiJob.findUnique({ where: { id: jobId } });
    if (!job || job.studioId !== studioId) {
      throw new NotFoundException('AI_JOB_NOT_FOUND');
    }
    return this.toView(job);
  }

  async enqueue(studioId: string, operationType: AiOperationType, payload: Prisma.InputJsonValue): Promise<AiJobView> {
    await this.aiQuota.assertCanConsume(studioId, operationType);

    const inFlight = await this.prisma.client.aiJob.count({
      where: { studioId, status: { in: ['queued', 'processing'] } },
    });
    if (inFlight >= MAX_CONCURRENT_PER_STUDIO) {
      throw new HttpException(
        {
          code: 'AI_CONCURRENCY_EXCEEDED',
          message: `Hai raggiunto il limite di ${String(MAX_CONCURRENT_PER_STUDIO)} elaborazioni AI simultanee. Attendi che le precedenti terminino.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const dbJob = await this.prisma.client.aiJob.create({
      data: { studioId, operationType, status: 'queued', requestPayload: payload },
    });

    await this.queue.add(
      operationType,
      { jobId: dbJob.id, studioId, operationType, payload: payload as Prisma.JsonValue },
      { jobId: dbJob.id },
    );

    return this.toView(dbJob);
  }

  private toView(job: AiJobRecord): AiJobView {
    return {
      jobId: job.id,
      status: job.status,
      progress: job.progress,
      step: job.step,
      operationType: job.operationType,
      result: job.result,
      error: job.error,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
    };
  }

  private async processJob(job: Job<AiJobData>): Promise<void> {
    const { jobId, studioId, operationType, payload } = job.data;
    await this.prisma.client.aiJob.update({
      where: { id: jobId },
      data: { status: 'processing', progress: 10, attempts: { increment: 1 } },
    });
    const payloadObj = (payload ?? {}) as Record<string, unknown>;
    const rawContent = serializeOpPayload(operationType, payloadObj);
    const { text: anonContent, map } = this.anonymizer.anonymize(rawContent);
    const cfg = await this.aiConfig.get(operationType);
    const messages = buildOpMessages(operationType, anonContent, payloadObj, cfg);
    const result = await this.openRouter.runPrompt({ messages, model: cfg.model || undefined });
    const restored = this.anonymizer.deanonymize(result.content, map);
    const tokensTotal = result.tokensIn + result.tokensOut;
    const costUsd = await this.pricing.getCostUsd(result.modelUsed, result.tokensIn, result.tokensOut);
    const parsed = await parseOperationResult(this.prisma, operationType, restored, payloadObj);
    await completeJob(this.prisma, jobId, {
      restored,
      parsed,
      modelUsed: result.modelUsed,
      tokensTotal,
      costUsd,
      payloadObj,
    });
    await this.aiQuota.consume(studioId, operationType, tokensTotal, costUsd);
    await persistDerivedRecord(this.prisma, operationType, restored, payloadObj);
  }

  private async onJobFailed(job: Job<AiJobData> | undefined, err: Error): Promise<void> {
    if (!job?.id) {
      return;
    }
    const isDeadLetter = job.attemptsMade >= (job.opts.attempts ?? ATTEMPTS);
    await this.prisma.client.aiJob
      .update({
        where: { id: job.id },
        data: {
          status: isDeadLetter ? 'dead' : 'failed',
          error: err.message,
          attempts: job.attemptsMade,
        },
      })
      .catch(() => {});
  }
}
