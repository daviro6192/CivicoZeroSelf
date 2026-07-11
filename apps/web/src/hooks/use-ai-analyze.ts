'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { api, ApiClientError } from '@/lib/api-client';
import type { AiJobResponseDto } from '@civicozero/shared';

const POLL_INTERVAL_MS = 1500;
const TERMINAL_STATUSES: ReadonlySet<string> = new Set(['completed', 'failed', 'dead']);

export type AiAnalyzeStatus = 'idle' | 'queued' | 'processing' | 'completed' | 'failed' | 'dead';

export interface AiAnalyzeResult {
  content: string;
  disclaimer?: string;
  warnings?: string[];
}

interface AiAnalyzeState {
  jobId: string | null;
  status: AiAnalyzeStatus;
  progress: number;
  step: string | null;
  result: AiAnalyzeResult | null;
  error: string | null;
}

const INITIAL_STATE: AiAnalyzeState = {
  jobId: null,
  status: 'idle',
  progress: 0,
  step: null,
  result: null,
  error: null,
};

export interface UseAiAnalyze extends AiAnalyzeState {
  start: (file: File) => Promise<string | null>;
  reset: () => void;
}

function asAnalyzeStatus(status: string): AiAnalyzeStatus {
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

function extractResultContent(value: unknown): AiAnalyzeResult | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const obj = value as { content?: unknown; disclaimer?: unknown; warnings?: unknown };
  if (typeof obj.content !== 'string') {
    return null;
  }
  return {
    content: obj.content,
    disclaimer: typeof obj.disclaimer === 'string' ? obj.disclaimer : undefined,
    warnings: Array.isArray(obj.warnings) ? obj.warnings.filter((w): w is string => typeof w === 'string') : undefined,
  };
}

export function useAiAnalyze(): UseAiAnalyze {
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
    async (file: File): Promise<string | null> => {
      clearTimer();
      setState({ ...INITIAL_STATE, status: 'queued' });
      try {
        const fd = new FormData();
        fd.append('file', file);
        const job = await api<AiJobResponseDto>('/ai/analyze-document', {
          method: 'POST',
          body: fd,
        });
        setState({
          jobId: job.jobId,
          status: asAnalyzeStatus(job.status),
          progress: job.progress,
          step: job.step ?? null,
          result: extractResultContent(job.result),
          error: job.error ?? null,
        });
        return job.jobId;
      } catch (err) {
        const message = err instanceof ApiClientError ? err.message : 'Errore sconosciuto';
        setState({ ...INITIAL_STATE, status: 'failed', error: message });
        return null;
      }
    },
    [clearTimer],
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
          status: asAnalyzeStatus(job.status),
          progress: job.progress,
          step: job.step ?? null,
          result: extractResultContent(job.result),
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
