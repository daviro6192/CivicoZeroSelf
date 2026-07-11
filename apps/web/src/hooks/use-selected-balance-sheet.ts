'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, ApiClientError } from '@/lib/api-client';
import type { BalanceSheetResponseDto } from '@civicozero/shared/dto/finance';

export interface SelectedBalanceSheet {
  id: string;
  year: number;
  type: 'preventivo' | 'consuntivo';
  total: number;
  lockedAt?: string | null;
  lines: { category: string; amount: number; notes?: string | null }[];
}

export function useSelectedBalanceSheet(): SelectedBalanceSheet | null {
  const params = useSearchParams();
  const bsid = params.get('bsid');
  const [sheet, setSheet] = useState<SelectedBalanceSheet | null>(null);

  useEffect(() => {
    if (!bsid) {
      setSheet(null);
      return;
    }
    void api<BalanceSheetResponseDto>(`/balance-sheets/${bsid}`)
      .then((res) => {
        setSheet({
          id: res.id,
          year: res.year,
          type: res.type,
          total: res.total,
          lockedAt: res.lockedAt ?? null,
          lines: (res.lines ?? []).map((l) => ({
            category: l.category,
            amount: l.amount,
            notes: l.notes ?? null,
          })),
        });
      })
      .catch((err: unknown) => {
        if (err instanceof ApiClientError) {
          setSheet(null);
        }
      });
  }, [bsid]);

  return sheet;
}
