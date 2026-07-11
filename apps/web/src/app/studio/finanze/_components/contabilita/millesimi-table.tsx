'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, Ruler } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import type { UnitResponseDto } from '@civicozero/shared/dto/units';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

function fmtMillesimi(value: number): string {
  return new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

function titolariNames(unit: UnitResponseDto): string {
  return unit.condomini.map((c) => c.condominoName).join(', ') || '—';
}

export function MillesimiTable({ buildingId }: { buildingId: string }): ReactElement {
  const [units, setUnits] = useState<UnitResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!buildingId) {
      setUnits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api<PaginatedResponse<UnitResponseDto>>(`/units?buildingId=${buildingId}&limit=200`);
      setUnits(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (units.length === 0) {
    return <EmptyState icon={Ruler} title="Nessuna unità" description="Nessuna unità censita per questo condominio." />;
  }

  const totalMillesimi = units.reduce((sum, unit) => sum + unit.millesimi, 0);

  return (
    <Card>
      <CardContent className="p-4">
        <div className="grid grid-cols-[1fr_auto] gap-x-4 border-b pb-2 text-xs font-medium text-muted-foreground sm:grid-cols-[80px_1fr_auto]">
          <span className="hidden sm:block">Unità</span>
          <span>Titolari</span>
          <span className="text-right">Millesimi</span>
        </div>
        <div className="divide-y">
          {units.map((unit) => (
            <div
              key={unit.id}
              className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-2 text-sm sm:grid-cols-[80px_1fr_auto]"
            >
              <span className="font-medium sm:font-normal">{unit.number}</span>
              <span className="col-span-2 truncate text-muted-foreground sm:col-span-1">{titolariNames(unit)}</span>
              <span className="col-start-2 row-start-1 text-right tabular-nums sm:col-start-3">
                {fmtMillesimi(unit.millesimi)}
              </span>
            </div>
          ))}
        </div>
        <div className="flex items-baseline justify-between border-t pt-2 text-sm font-semibold">
          <span>Totale</span>
          <span className="tabular-nums">{fmtMillesimi(totalMillesimi)}</span>
        </div>
      </CardContent>
    </Card>
  );
}
