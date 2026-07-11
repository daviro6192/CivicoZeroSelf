import { ForbiddenException, NotFoundException } from '@nestjs/common';

const queueAdd = jest.fn(() => Promise.resolve({ id: 'job-1' }));
const queueClose = jest.fn(() => Promise.resolve());
const workerOn = jest.fn();
const workerClose = jest.fn(() => Promise.resolve());

jest.mock('bullmq', () => ({
  Queue: jest.fn().mockImplementation(() => ({ add: queueAdd, close: queueClose })),
  Worker: jest.fn().mockImplementation(() => ({ on: workerOn, close: workerClose })),
}));

import { AiPipelineService } from '../ai-pipeline.service';

const STUDIO_ID = '00000000-0000-0000-0000-000000000001';
const JOB_ID = '11111111-1111-1111-1111-111111111111';

function buildService(
  opts: {
    assertCanConsume?: jest.Mock;
    consume?: jest.Mock;
    runPrompt?: jest.Mock;
    jobRecord?: Record<string, unknown> | null;
    anonymize?: jest.Mock;
    deanonymize?: jest.Mock;
    inFlightCount?: number;
    getCostUsd?: jest.Mock;
    getConfig?: jest.Mock;
  } = {},
): {
  service: AiPipelineService;
  prisma: {
    client: {
      aiJob: { create: jest.Mock; update: jest.Mock; findUnique: jest.Mock; count: jest.Mock };
    };
  };
  aiQuota: { assertCanConsume: jest.Mock; consume: jest.Mock };
  openRouter: { runPrompt: jest.Mock };
  anonymizer: { anonymize: jest.Mock; deanonymize: jest.Mock };
  pricing: { getCostUsd: jest.Mock };
  aiConfig: { get: jest.Mock };
} {
  const prisma = {
    client: {
      aiJob: {
        create: jest.fn(() =>
          Promise.resolve({
            id: JOB_ID,
            status: 'queued',
            progress: 0,
            step: null,
            operationType: 'document_analysis',
            result: null,
            error: null,
            createdAt: new Date('2026-04-27T10:00:00Z'),
            completedAt: null,
          }),
        ),
        update: jest.fn(() => Promise.resolve({})),
        findUnique: jest.fn(() => Promise.resolve(opts.jobRecord ?? null)),
        count: jest.fn(() => Promise.resolve(opts.inFlightCount ?? 0)),
      },
    },
  };
  const aiQuota = {
    assertCanConsume: opts.assertCanConsume ?? jest.fn(() => Promise.resolve()),
    consume: opts.consume ?? jest.fn(() => Promise.resolve({})),
  };
  const openRouter = {
    runPrompt:
      opts.runPrompt ??
      jest.fn(() =>
        Promise.resolve({
          content: 'summary',
          tokensIn: 10,
          tokensOut: 5,
          modelUsed: 'anthropic/claude-3-haiku',
        }),
      ),
  };
  const fakeMap: ReadonlyMap<string, string> = new Map([['[CF_1]', 'RSSMRA85M01H501Z']]);
  const anonymizer = {
    anonymize: opts.anonymize ?? jest.fn((text: string) => ({ text: `ANON(${text})`, map: fakeMap })),
    deanonymize: opts.deanonymize ?? jest.fn((text: string) => `RESTORED(${text})`),
  };
  const pricing = {
    getCostUsd: opts.getCostUsd ?? jest.fn(() => Promise.resolve(0.0042)),
  };
  const aiConfig = {
    get:
      opts.getConfig ??
      jest.fn(() =>
        Promise.resolve({
          systemPrompt: 'system prompt',
          userPromptInstruction: 'instruction',
          model: '',
        }),
      ),
  };
  const service = new AiPipelineService(prisma as any, aiQuota as any, openRouter as any, anonymizer as any);
  (service as unknown as { pricing: unknown }).pricing = pricing;
  (service as unknown as { aiConfig: unknown }).aiConfig = aiConfig;
  return { service, prisma, aiQuota, openRouter, anonymizer, pricing, aiConfig };
}

describe('AiPipelineService', () => {
  beforeEach(() => {
    queueAdd.mockClear();
    queueClose.mockClear();
    workerOn.mockClear();
    workerClose.mockClear();
  });

  describe('submitAnalyzeDocument', () => {
    it('asserts quota, creates ai_job and enqueues', async () => {
      const { service, prisma, aiQuota } = buildService();
      const result = await service.submitAnalyzeDocument(STUDIO_ID, { content: 'hello' });

      expect(aiQuota.assertCanConsume).toHaveBeenCalledWith(STUDIO_ID, 'document_analysis');
      expect(prisma.client.aiJob.create).toHaveBeenCalledWith({
        data: {
          studioId: STUDIO_ID,
          operationType: 'document_analysis',
          status: 'queued',
          requestPayload: { content: 'hello' },
        },
      });
      expect(queueAdd).toHaveBeenCalledWith(
        'document_analysis',
        expect.objectContaining({ jobId: JOB_ID, studioId: STUDIO_ID, operationType: 'document_analysis' }),
        { jobId: JOB_ID },
      );
      expect(result).toMatchObject({
        jobId: JOB_ID,
        status: 'queued',
        progress: 0,
        operationType: 'document_analysis',
      });
    });

    it('rejects when quota is exhausted', async () => {
      const { service } = buildService({
        assertCanConsume: jest.fn(() => Promise.reject(new ForbiddenException('AI_QUOTA_EXCEEDED'))),
      });
      await expect(service.submitAnalyzeDocument(STUDIO_ID, { content: 'x' })).rejects.toThrow(ForbiddenException);
    });

    it('rejects with 429 AI_CONCURRENCY_EXCEEDED when 3+ jobs in flight for studio', async () => {
      const { service, prisma } = buildService({ inFlightCount: 3 });
      await expect(service.submitAnalyzeDocument(STUDIO_ID, { content: 'x' })).rejects.toMatchObject({
        response: { code: 'AI_CONCURRENCY_EXCEEDED' },
      });
      expect(prisma.client.aiJob.create).not.toHaveBeenCalled();
    });
  });

  describe('getJob', () => {
    it('returns job view when studio matches', async () => {
      const { service } = buildService({
        jobRecord: {
          id: JOB_ID,
          studioId: STUDIO_ID,
          status: 'completed',
          progress: 100,
          step: null,
          operationType: 'document_analysis',
          result: { content: 'ok' },
          error: null,
          createdAt: new Date('2026-04-27T10:00:00Z'),
          completedAt: new Date('2026-04-27T10:00:05Z'),
        },
      });
      const view = await service.getJob(JOB_ID, STUDIO_ID);
      expect(view.jobId).toBe(JOB_ID);
      expect(view.status).toBe('completed');
      expect(view.result).toEqual({ content: 'ok' });
    });

    it('throws NotFoundException when job missing', async () => {
      const { service } = buildService({ jobRecord: null });
      await expect(service.getJob(JOB_ID, STUDIO_ID)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when studio mismatches', async () => {
      const { service } = buildService({
        jobRecord: {
          id: JOB_ID,
          studioId: 'other-studio',
          status: 'completed',
          progress: 100,
          step: null,
          operationType: 'document_analysis',
          result: null,
          error: null,
          createdAt: new Date(),
          completedAt: null,
        },
      });
      await expect(service.getJob(JOB_ID, STUDIO_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('processJob', () => {
    it('updates job through processing -> completed and consumes quota', async () => {
      const { service, prisma, aiQuota, openRouter } = buildService();
      const job = {
        id: JOB_ID,
        data: { jobId: JOB_ID, studioId: STUDIO_ID, operationType: 'document_analysis', payload: { content: 'doc' } },
      };
      await (service as unknown as { processJob: (j: unknown) => Promise<void> }).processJob(job);

      expect(prisma.client.aiJob.update).toHaveBeenNthCalledWith(1, {
        where: { id: JOB_ID },
        data: expect.objectContaining({ status: 'processing', progress: 10 }),
      });
      expect(openRouter.runPrompt).toHaveBeenCalledWith(
        expect.objectContaining({
          messages: expect.arrayContaining([expect.objectContaining({ role: 'user' })]),
        }),
      );
      expect(prisma.client.aiJob.update).toHaveBeenNthCalledWith(2, {
        where: { id: JOB_ID },
        data: expect.objectContaining({
          status: 'completed',
          progress: 100,
          tokensUsed: 15,
          modelUsed: 'anthropic/claude-3-haiku',
          costUsd: 0.0042,
          result: expect.objectContaining({
            disclaimer: expect.stringMatching(/CivicoZero non si assume/),
            warnings: [],
          }),
        }),
      });
      expect(aiQuota.consume).toHaveBeenCalledWith(STUDIO_ID, 'document_analysis', 15, 0.0042);
    });

    it('forwards extractor warnings into the result', async () => {
      const { service, prisma } = buildService();
      const job = {
        id: JOB_ID,
        data: {
          jobId: JOB_ID,
          studioId: STUDIO_ID,
          operationType: 'document_analysis',
          payload: { content: 'doc', warnings: ['Pagina 1 ruotata'], filename: 'a.jpg' },
        },
      };
      await (service as unknown as { processJob: (j: unknown) => Promise<void> }).processJob(job);
      expect(prisma.client.aiJob.update).toHaveBeenNthCalledWith(2, {
        where: { id: JOB_ID },
        data: expect.objectContaining({
          result: expect.objectContaining({ warnings: ['Pagina 1 ruotata'] }),
        }),
      });
    });

    it('anonymizes content before runPrompt and deanonymizes the response', async () => {
      const map = new Map([['[CF_1]', 'RSSMRA85M01H501Z']]);
      const { service, prisma, openRouter, anonymizer } = buildService({
        anonymize: jest.fn((text: string) => ({ text: text.replace('RSSMRA85M01H501Z', '[CF_1]'), map })),
        deanonymize: jest.fn((text: string, m: ReadonlyMap<string, string>) => {
          let out = text;
          for (const [ph, orig] of m) out = out.split(ph).join(orig);
          return out;
        }),
        runPrompt: jest.fn(() =>
          Promise.resolve({
            content: 'Documento di [CF_1] confermato',
            tokensIn: 10,
            tokensOut: 5,
            modelUsed: 'anthropic/claude-3-haiku',
          }),
        ),
      });
      const job = {
        id: JOB_ID,
        data: {
          jobId: JOB_ID,
          studioId: STUDIO_ID,
          operationType: 'document_analysis',
          payload: { content: 'Cliente RSSMRA85M01H501Z paga' },
        },
      };
      await (service as unknown as { processJob: (j: unknown) => Promise<void> }).processJob(job);

      expect(anonymizer.anonymize).toHaveBeenCalledWith('Cliente RSSMRA85M01H501Z paga');
      const promptCall = openRouter.runPrompt.mock.calls[0][0] as { messages: Array<{ content: string }> };
      const userMessage = promptCall.messages.find((m) => m.content.includes('[CF_1]'));
      expect(userMessage).toBeDefined();
      expect(promptCall.messages.some((m) => m.content.includes('RSSMRA85M01H501Z'))).toBe(false);

      expect(prisma.client.aiJob.update).toHaveBeenNthCalledWith(2, {
        where: { id: JOB_ID },
        data: expect.objectContaining({
          status: 'completed',
          result: expect.objectContaining({
            content: 'Documento di RSSMRA85M01H501Z confermato',
          }),
        }),
      });
    });
  });

  describe('processJob bank_parsing', () => {
    it('parses items, runs reconciliation queries and persists parsed result', async () => {
      const { service, prisma, openRouter } = buildService({
        runPrompt: jest.fn(() =>
          Promise.resolve({
            content: JSON.stringify({
              items: [
                {
                  date: '2026-03-15',
                  description: 'Bonifico rata Q1',
                  amount: 850,
                  type: 'entrata',
                  category: 'Rate',
                  confidenceParse: 0.95,
                  confidenceCategory: 0.9,
                },
              ],
              truncated: false,
            }),
            tokensIn: 20,
            tokensOut: 30,
            modelUsed: 'anthropic/claude-3-haiku',
          }),
        ),
      });
      const prismaClient = prisma.client as unknown as {
        rate: { findMany: jest.Mock };
        transaction: { findMany: jest.Mock };
        supplier: { findMany: jest.Mock };
      };
      prismaClient.rate = {
        findMany: jest.fn(() =>
          Promise.resolve([
            {
              id: 'rate1',
              amount: 850,
              paidAmount: 0,
              year: 2026,
              quarter: 'q1',
              unit: {
                number: 'A1',
                unitCondomini: [{ condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } } }],
              },
            },
          ]),
        ),
      };
      prismaClient.transaction = { findMany: jest.fn(() => Promise.resolve([])) };
      prismaClient.supplier = { findMany: jest.fn(() => Promise.resolve([])) };

      const job = {
        id: JOB_ID,
        data: {
          jobId: JOB_ID,
          studioId: STUDIO_ID,
          operationType: 'bank_parsing',
          payload: {
            content: 'estratto raw text',
            warnings: [],
            filename: 'estratto.pdf',
            buildingId: '22222222-2222-2222-2222-222222222222',
            knownCategories: ['Rate', 'Pulizie'],
          },
        },
      };
      await (service as unknown as { processJob: (j: unknown) => Promise<void> }).processJob(job);

      expect(openRouter.runPrompt).toHaveBeenCalledWith(
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({ content: expect.stringContaining('Rate, Pulizie') }),
          ]),
        }),
      );
      expect(prismaClient.rate.findMany).toHaveBeenCalled();
      expect(prismaClient.supplier.findMany).toHaveBeenCalled();
      expect(prisma.client.aiJob.update).toHaveBeenNthCalledWith(2, {
        where: { id: JOB_ID },
        data: expect.objectContaining({
          result: expect.objectContaining({
            parsed: expect.objectContaining({
              items: expect.arrayContaining([
                expect.objectContaining({
                  amount: 850,
                  reconciliation: expect.objectContaining({ type: 'rate', targetId: 'rate1' }),
                }),
              ]),
              truncated: false,
            }),
          }),
        }),
      });
    });
  });

  describe('onJobFailed', () => {
    it('marks status dead on terminal failure', async () => {
      const { service, prisma } = buildService();
      const job = { id: JOB_ID, attemptsMade: 3, opts: { attempts: 3 } };
      const err = new Error('boom');
      await (service as unknown as { onJobFailed: (j: unknown, e: Error) => Promise<void> }).onJobFailed(job, err);

      expect(prisma.client.aiJob.update).toHaveBeenCalledWith({
        where: { id: JOB_ID },
        data: { status: 'dead', error: 'boom', attempts: 3 },
      });
    });

    it('marks status failed when retries remain', async () => {
      const { service, prisma } = buildService();
      const job = { id: JOB_ID, attemptsMade: 1, opts: { attempts: 3 } };
      await (service as unknown as { onJobFailed: (j: unknown, e: Error) => Promise<void> }).onJobFailed(
        job,
        new Error('temp'),
      );
      expect(prisma.client.aiJob.update).toHaveBeenCalledWith({
        where: { id: JOB_ID },
        data: { status: 'failed', error: 'temp', attempts: 1 },
      });
    });
  });
});
