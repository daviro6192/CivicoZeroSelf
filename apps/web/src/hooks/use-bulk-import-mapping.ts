'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { api, ApiClientError } from '@/lib/api-client';
import type { AiJobResponseDto } from '@civicozero/shared';

const POLL_INTERVAL_MS = 1500;
const TERMINAL_STATUSES: ReadonlySet<string> = new Set(['completed', 'failed', 'dead']);

export type BulkImportStatus = 'idle' | 'queued' | 'processing' | 'completed' | 'failed' | 'dead';

export type ColumnMappingDraft = Partial<
  Record<'firstName' | 'lastName' | 'email' | 'phone' | 'codiceFiscale' | 'unitNumber' | 'titolo', string>
>;

export interface BulkImportResult {
  content: string;
  disclaimer?: string;
  warnings?: string[];
  parsed?: { columnMapping: ColumnMappingDraft; confidence: number };
}

interface State {
  jobId: string | null;
  status: BulkImportStatus;
  progress: number;
  step: string | null;
  result: BulkImportResult | null;
  error: string | null;
}

const INITIAL_STATE: State = {
  jobId: null,
  status: 'idle',
  progress: 0,
  step: null,
  result: null,
  error: null,
};

export interface UseBulkImportMapping extends State {
  start: (file: File) => Promise<string | null>;
  reset: () => void;
}

function asStatus(status: string): BulkImportStatus {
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

function extractParsed(raw: unknown): { columnMapping: ColumnMappingDraft; confidence: number } | undefined {
  if (!raw || typeof raw !== 'object') {
    return undefined;
  }
  const parsed = raw as Record<string, unknown>;
  const mapping = (parsed.columnMapping as ColumnMappingDraft | undefined) ?? {};
  const confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 0;
  return { columnMapping: mapping, confidence };
}

function extractResult(value: unknown): BulkImportResult | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const obj = value as Record<string, unknown>;
  if (typeof obj.content !== 'string') {
    return null;
  }
  return {
    content: obj.content,
    disclaimer: typeof obj.disclaimer === 'string' ? obj.disclaimer : undefined,
    warnings: Array.isArray(obj.warnings) ? obj.warnings.filter((w): w is string => typeof w === 'string') : undefined,
    parsed: extractParsed(obj.parsed),
  };
}

export function useBulkImportMapping(): UseBulkImportMapping {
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
        const job = await api<AiJobResponseDto>('/bulk-import/condomini-mapping', {
          method: 'POST',
          body: fd,
        });
        setState({
          jobId: TERMINAL_STATUSES.has(job.status) ? null : job.jobId,
          status: asStatus(job.status),
          progress: job.progress,
          step: job.step ?? null,
          result: extractResult(job.result),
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
