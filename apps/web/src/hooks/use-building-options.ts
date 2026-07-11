'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api-client';

interface BuildingOption {
  id: string;
  name: string;
}

interface PaginatedResponse {
  data: BuildingOption[];
  meta: { total: number };
}

export function useBuildingOptions(): BuildingOption[] {
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await api<PaginatedResponse>('/buildings?limit=100');
      setBuildings(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return buildings;
}
