'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { api, ApiClientError } from '@/lib/api-client';
import type { AiJobResponseDto } from '@civicozero/shared';

const POLL_INTERVAL_MS = 1500;
const TERMINAL_STATUSES: ReadonlySet<string> = new Set(['completed', 'failed', 'dead']);

export type AiSummaryKind = 'consuntivo' | 'preventivo';

export type AiSummaryStatus = 'idle' | 'queued' | 'processing' | 'completed' | 'failed' | 'dead';

export interface AiSummaryResult {
  content: string;
  disclaimer?: string;
  warnings?: string[];
  cached?: boolean;
}

interface AiSummaryState {
  jobId: string | null;
  status: AiSummaryStatus;
  progress: number;
  step: string | null;
  result: AiSummaryResult | null;
  error: string | null;
}

const INITIAL_STATE: AiSummaryState = {
  jobId: null,
  status: 'idle',
  progress: 0,
  step: null,
  result: null,
  error: null,
};

export interface UseAiSummary extends AiSummaryState {
  start: (params: { buildingId: string; balanceSheetId: string; force?: boolean }) => Promise<string | null>;
  reset: () => void;
}

function asStatus(status: string): AiSummaryStatus {
  if (
    status === 'queued' ||
    status === 'processing' ||
    status === 'completed' ||
    status === 'failed' ||
    status === 'dead'
  ) {
    return status;
  }
  return 'processing';
}

function extractResult(value: unknown): AiSummaryResult | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const obj = value as { content?: unknown; disclaimer?: unknown; warnings?: unknown; cached?: unknown };
  if (typeof obj.content !== 'string') {
    return null;
  }
  return {
    content: obj.content,
    disclaimer: typeof obj.disclaimer === 'string' ? obj.disclaimer : undefined,
    warnings: Array.isArray(obj.warnings) ? obj.warnings.filter((w): w is string => typeof w === 'string') : undefined,
    cached: obj.cached === true,
  };
}

function endpointFor(kind: AiSummaryKind): string {
  return kind === 'consuntivo' ? '/ai/summarize-balance' : '/ai/summarize-preventivo';
}

export function useAiSummary(kind: AiSummaryKind): UseAiSummary {
  const [state, setState] = useState(INITIAL_STATE);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearTimer();
    setState(INITIAL_STATE);
  }, [clearTimer]);

  const start = useCallback(
    async (params: { buildingId: string; balanceSheetId: string; force?: boolean }): Promise<string | null> => {
      clearTimer();
      setState({ ...INITIAL_STATE, status: 'queued' });
      try {
        const job = await api<AiJobResponseDto>(endpointFor(kind), {
          method: 'POST',
          body: JSON.stringify(params),
        });
        const status = asStatus(job.status);
        const result = extractResult(job.result);
        setState({
          jobId: TERMINAL_STATUSES.has(job.status) ? null : job.jobId,
          status,
          progress: job.progress,
          step: job.step ?? null,
          result,
          error: job.error ?? null,
        });
        return job.jobId;
      } catch (err) {
        const message = err instanceof ApiClientError ? err.message : 'Errore sconosciuto';
        setState({ ...INITIAL_STATE, status: 'failed', error: message });
        return null;
      }
    },
    [clearTimer, kind],
  );

  useEffect(() => {
    if (!state.jobId) {
      return undefined;
    }
    const jobId = state.jobId;
    const pollOnce = async (): Promise<void> => {
      try {
        const job = await api<AiJobResponseDto>(`/ai/jobs/${jobId}`, { silent: true });
        setState((prev) => ({
          ...prev,
          status: asStatus(job.status),
          progress: job.progress,
          step: job.step ?? null,
          result: extractResult(job.result),
          error: job.error ?? null,
        }));
        if (TERMINAL_STATUSES.has(job.status)) {
          clearInterval(id);
          timerRef.current = null;
        }
      } catch (err) {
        const message = err instanceof ApiClientError ? err.message : 'Errore polling';
        setState((prev) => ({ ...prev, status: 'failed', error: message }));
        clearInterval(id);
        timerRef.current = null;
      }
    };
    const id = setInterval((): void => {
      void pollOnce();
    }, POLL_INTERVAL_MS);
    timerRef.current = id;
    return (): void => {
      clearInterval(id);
      timerRef.current = null;
    };
  }, [state.jobId]);

  return { ...state, start, reset };
}
