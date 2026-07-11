'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { api, ApiClientError } from '@/lib/api-client';
import type { AiJobResponseDto } from '@civicozero/shared';

const POLL_INTERVAL_MS = 1500;
const TERMINAL_STATUSES: ReadonlySet<string> = new Set(['completed', 'failed', 'dead']);

export type AiBankStatementStatus = 'idle' | 'queued' | 'processing' | 'completed' | 'failed' | 'dead';

export type BankReconciliation = {
  type: 'rate' | 'transaction' | 'supplier';
  targetId: string;
  confidence: number;
  reason: string;
};

export interface BankStatementParsedItem {
  date: string;
  description: string;
  amount: number;
  type: 'entrata' | 'uscita';
  category: string;
  confidenceParse: number;
  confidenceCategory: number;
  reconciliation: BankReconciliation | null;
}

export interface BankStatementParsed {
  items: BankStatementParsedItem[];
  truncated: boolean;
  overallConfidence: number;
}

export interface AiBankStatementResult {
  content: string;
  disclaimer?: string;
  warnings?: string[];
  parsed?: BankStatementParsed;
}

interface State {
  jobId: string | null;
  status: AiBankStatementStatus;
  progress: number;
  step: string | null;
  result: AiBankStatementResult | null;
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

export interface UseAiBankStatement extends State {
  start: (file: File, buildingId: string) => Promise<string | null>;
  reset: () => void;
}

function asStatus(status: string): AiBankStatementStatus {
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

function extractReconciliation(raw: unknown): BankReconciliation | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const r = raw as Record<string, unknown>;
  if (
    (r.type !== 'rate' && r.type !== 'transaction' && r.type !== 'supplier') ||
    typeof r.targetId !== 'string' ||
    typeof r.confidence !== 'number' ||
    typeof r.reason !== 'string'
  ) {
    return null;
  }
  return { type: r.type, targetId: r.targetId, confidence: r.confidence, reason: r.reason };
}

function isValidItemBase(r: Record<string, unknown>): boolean {
  if (typeof r.date !== 'string' || typeof r.description !== 'string') {
    return false;
  }
  if (typeof r.amount !== 'number' || typeof r.category !== 'string') {
    return false;
  }
  return r.type === 'entrata' || r.type === 'uscita';
}

function extractItem(raw: unknown): BankStatementParsedItem | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const r = raw as Record<string, unknown>;
  if (!isValidItemBase(r)) {
    return null;
  }
  return {
    date: r.date as string,
    description: r.description as string,
    amount: r.amount as number,
    type: r.type as 'entrata' | 'uscita',
    category: r.category as string,
    confidenceParse: typeof r.confidenceParse === 'number' ? r.confidenceParse : 0,
    confidenceCategory: typeof r.confidenceCategory === 'number' ? r.confidenceCategory : 0,
    reconciliation: extractReconciliation(r.reconciliation),
  };
}

function extractParsed(raw: unknown): BankStatementParsed | undefined {
  if (!raw || typeof raw !== 'object') {
    return undefined;
  }
  const p = raw as Record<string, unknown>;
  const itemsRaw = Array.isArray(p.items) ? p.items : [];
  const items = itemsRaw.map(extractItem).filter((it): it is BankStatementParsedItem => it !== null);
  return {
    items,
    truncated: p.truncated === true,
    overallConfidence: typeof p.overallConfidence === 'number' ? p.overallConfidence : 0,
  };
}

function extractResult(value: unknown): AiBankStatementResult | null {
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

export function useAiBankStatement(): UseAiBankStatement {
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
    async (file: File, buildingId: string): Promise<string | null> => {
      clearTimer();
      setState({ ...INITIAL_STATE, status: 'queued' });
      try {
        const fd = new FormData();
        fd.append('file', file);
        const job = await api<AiJobResponseDto>(
          `/ai/parse-bank-statement?buildingId=${encodeURIComponent(buildingId)}`,
          { method: 'POST', body: fd },
        );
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
