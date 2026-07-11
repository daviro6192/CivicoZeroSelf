'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import type { BalanceSheetResponseDto } from '@civicozero/shared/dto/finance';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

export function useBalanceSheetId(buildingId: string, year: number, type: 'consuntivo' | 'preventivo'): string | null {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    if (!buildingId) {
      setId(null);
      return;
    }
    void api<PaginatedResponse<BalanceSheetResponseDto>>(
      `/balance-sheets?buildingId=${buildingId}&year=${String(year)}&type=${type}&limit=1`,
    )
      .then((res) => {
        setId(res.data[0]?.id ?? null);
      })
      .catch(() => {
        setId(null);
      });
  }, [buildingId, year, type]);
  return id;
}
