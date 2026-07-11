'use client';

import { useState, useEffect, useCallback } from 'react';
import { api, ApiClientError } from '@/lib/api-client';
import type { AiUsageResponseDto } from '@civicozero/shared';

export interface UseAiUsage {
  data: AiUsageResponseDto | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useAiUsage(): UseAiUsage {
  const [data, setData] = useState<AiUsageResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const usage = await api<AiUsageResponseDto>('/studio/ai-usage', { silent: true });
      setData(usage);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Errore caricamento utilizzo AI');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}
