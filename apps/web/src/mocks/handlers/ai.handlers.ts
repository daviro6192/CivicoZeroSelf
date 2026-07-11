import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';

const BASE = '/api/v1';

interface MockJob {
  jobId: string;
  studioId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'dead';
  progress: number;
  step: string | null;
  operationType: string;
  result: { content: string; disclaimer?: string; warnings?: string[] } | null;
  error: string | null;
  createdAt: string;
  completedAt: string | null;
  pollCount: number;
}

const MOCK_DISCLAIMER =
  'Risultato generato automaticamente da AI. Verificare sempre i dati prima di utilizzarli. CivicoZero non si assume responsabilità per errori, omissioni o interpretazioni inesatte.';

const mockJobs: Record<string, MockJob> = {};

function createJob(operationType: string, summaryContent: string): MockJob {
  const jobId = `job_${String(Date.now())}_${String(Math.floor(Math.random() * 1000))}`;
  const job: MockJob = {
    jobId,
    studioId: 'mock-studio',
    status: 'queued',
    progress: 0,
    step: 'In coda...',
    operationType,
    result: null,
    error: null,
    createdAt: new Date().toISOString(),
    completedAt: null,
    pollCount: 0,
  };
  mockJobs[jobId] = job;
  // simulazione transizione: dopo 2 poll diventa completed
  void simulateProgress(jobId, summaryContent);
  return job;
}

async function simulateProgress(jobId: string, summaryContent: string): Promise<void> {
  await new Promise((r) => setTimeout(r, 800));
  const queued = mockJobs[jobId];
  if (!queued) return;
  queued.status = 'processing';
  queued.progress = 50;
  queued.step = 'Analisi in corso...';
  await new Promise((r) => setTimeout(r, 1500));
  const processing = mockJobs[jobId];
  if (!processing) return;
  processing.status = 'completed';
  processing.progress = 100;
  processing.step = null;
  processing.result = {
    content: summaryContent,
    disclaimer: MOCK_DISCLAIMER,
    warnings: [],
  };
  processing.completedAt = new Date().toISOString();
}

export const aiHandlers: HttpHandler[] = [
  http.post(`${BASE}/ai/analyze-document`, async () => {
    await delay(200);
    const job = createJob(
      'document_analysis',
      'Riassunto del documento (mock):\n• tema principale identificato\n• importi e date estratti\n• azioni suggerite',
    );
    return HttpResponse.json(
      {
        jobId: job.jobId,
        status: job.status,
        progress: job.progress,
        step: job.step,
        operationType: job.operationType,
        result: job.result,
        error: job.error,
        createdAt: job.createdAt,
        completedAt: job.completedAt,
      },
      { status: 202 },
    );
  }),

  http.post(`${BASE}/bulk-import/condomini-mapping`, async () => {
    await delay(200);
    const job = createJob('bulk_import', 'Importati 5 condomini (mock).');
    return HttpResponse.json({ jobId: job.jobId, status: job.status }, { status: 202 });
  }),

  http.post(`${BASE}/ai/parse-bank-statement`, async () => {
    await delay(200);
    const job = createJob('bank_parsing', 'Parsing estratto conto completato (mock).');
    return HttpResponse.json({ jobId: job.jobId, status: job.status }, { status: 202 });
  }),

  http.post(`${BASE}/ai/summarize-balance`, async () => {
    await delay(200);
    return HttpResponse.json({
      summary: 'Bilancio 2025 con spese totali di EUR 26.000 (mock).',
      highlights: ['Manutenzione +12%', 'Utenze stabili'],
    });
  }),

  http.post(`${BASE}/ai/summarize-preventivo`, async () => {
    await delay(200);
    return HttpResponse.json({
      summary: 'Preventivo 2026: spese previste EUR 28.000 (mock).',
      highlights: ['Manutenzione straordinaria pianificata'],
    });
  }),

  http.get(`${BASE}/ai/jobs/:jobId`, async ({ params }) => {
    await delay(200);
    const job = mockJobs[params.jobId as string];
    if (!job) return HttpResponse.json({ message: 'Job not found' }, { status: 404 });
    return HttpResponse.json({
      jobId: job.jobId,
      status: job.status,
      progress: job.progress,
      step: job.step,
      operationType: job.operationType,
      result: job.result,
      error: job.error,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
    });
  }),

  http.get(`${BASE}/studio/ai-usage`, async () => {
    await delay(200);
    return HttpResponse.json({
      studioId: 'mock-studio',
      month: new Date().toISOString().slice(0, 7),
      operations: [
        { operationType: 'document_analysis', used: 12, limit: 50, tokensUsed: 4200, remaining: 38 },
        { operationType: 'bank_parsing', used: 3, limit: 20, tokensUsed: 1500, remaining: 17 },
        { operationType: 'balance_summary', used: 2, limit: 10, tokensUsed: 800, remaining: 8 },
        { operationType: 'preventivo_summary', used: 1, limit: 10, tokensUsed: 400, remaining: 9 },
        { operationType: 'bulk_import', used: 1, limit: 5, tokensUsed: 300, remaining: 4 },
      ],
      totalTokens: 7200,
      estimatedCost: 0,
    });
  }),
];
