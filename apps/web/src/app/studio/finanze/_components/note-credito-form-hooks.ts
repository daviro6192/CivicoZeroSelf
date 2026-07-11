'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api-client';
import type { RateResponseDto } from '@civicozero/shared/dto/finance';
import type { CondominoResponseDto } from '@civicozero/shared/dto/condomini';

export interface UnitOption {
  unitId: string;
  unitNumber: string;
  floor: number;
}

interface PaginatedResponse<T> {
  data: T[];
}

export function useCondominoUnits(condominoId: string): UnitOption[] {
  const [units, setUnits] = useState<UnitOption[]>([]);
  useEffect(() => {
    if (!condominoId) {
      setUnits([]);
      return;
    }
    void api<CondominoResponseDto>(`/condomini/${condominoId}`)
      .then((c) => {
        setUnits(c.units.map((u) => ({ unitId: u.unitId, unitNumber: u.unitNumber, floor: u.floor })));
      })
      .catch(() => {
        setUnits([]);
      });
  }, [condominoId]);
  return units;
}

export function useRatesForCondomino(condominoId: string, buildingId: string): RateResponseDto[] {
  const [rates, setRates] = useState<RateResponseDto[]>([]);
  useEffect(() => {
    if (!condominoId) {
      setRates([]);
      return;
    }
    void api<PaginatedResponse<RateResponseDto>>(`/rates?condominoId=${condominoId}&buildingId=${buildingId}&limit=50`)
      .then((res) => {
        setRates(res.data.filter((r) => r.status !== 'paid'));
      })
      .catch(() => {
        setRates([]);
      });
  }, [condominoId, buildingId]);
  return rates;
}
