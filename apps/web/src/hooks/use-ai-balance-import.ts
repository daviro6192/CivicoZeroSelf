'use client';

import { useCallback, useRef, useState } from 'react';
import { api, getAccessToken } from '@/lib/api-client';
import type { AiJobResponseDto } from '@civicozero/shared';

export interface AiBalanceImportLine {
  category: string;
  amount: number;
  notes?: string;
}

export interface AiBalanceImportParsed {
  year: number;
  type: 'preventivo' | 'consuntivo';
  lines: AiBalanceImportLine[];
  confidence: number;
}

export interface AiBalanceImportResult {
  content: string;
  warnings: string[];
  disclaimer: string;
  parsed?: AiBalanceImportParsed;
}

export interface UseAiBalanceImport {
  status: 'idle' | 'queued' | 'processing' | 'completed' | 'failed' | 'dead';
  progress: number;
  step: string | null;
  error: string | null;
  result: AiBalanceImportResult | null;
  start: (file: File, buildingId: string) => Promise<void>;
  reset: () => void;
}

const POLL_INTERVAL_MS = 1500;
const MAX_POLLS = 60;
const TERMINAL = new Set(['completed', 'failed', 'dead']);

async function uploadFile(file: File, buildingId: string): Promise<AiJobResponseDto> {
  const form = new FormData();
  form.append('file', file);
  const token = getAccessToken();
  const url = `/api/v1/ai/import-balance-sheet?buildingId=${encodeURIComponent(buildingId)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
    credentials: 'include',
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? `Errore upload (HTTP ${String(res.status)})`);
  }
  return (await res.json()) as AiJobResponseDto;
}

export function useAiBalanceImport(): UseAiBalanceImport {
  const [status, setStatus] = useState<UseAiBalanceImport['status']>('idle');
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiBalanceImportResult | null>(null);
  const pollingRef = useRef(false);

  const poll = useCallback(async (jobId: string): Promise<void> => {
    pollingRef.current = true;
    for (let i = 0; i < MAX_POLLS; i++) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      const job = await api<AiJobResponseDto>(`/ai/jobs/${jobId}`, { silent: true });
      setStatus(job.status as UseAiBalanceImport['status']);
      setProgress(job.progress);
      setStep(job.step ?? null);
      if (TERMINAL.has(job.status)) {
        if (job.status === 'completed') {
          setResult(job.result as unknown as AiBalanceImportResult);
        } else {
          setError(job.error ?? 'Elaborazione AI fallita');
        }
        pollingRef.current = false;
        return;
      }
    }
    pollingRef.current = false;
  }, []);

  const start = useCallback(
    async (file: File, buildingId: string): Promise<void> => {
      setStatus('queued');
      setProgress(0);
      setError(null);
      setResult(null);
      try {
        const job = await uploadFile(file, buildingId);
        await poll(job.jobId);
      } catch (e) {
        setStatus('failed');
        setError(e instanceof Error ? e.message : 'Errore');
      }
    },
    [poll],
  );

  const reset = useCallback((): void => {
    setStatus('idle');
    setProgress(0);
    setStep(null);
    setError(null);
    setResult(null);
  }, []);

  return { status, progress, step, error, result, start, reset };
}
