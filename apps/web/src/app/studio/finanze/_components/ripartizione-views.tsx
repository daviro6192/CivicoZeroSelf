'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

const COLORS = ['#17365d', '#4f81bd', '#dedabb', '#10b981', '#f59e0b', '#8b5cf6', '#6b7280'];

export interface ExpenseCategory {
  category: string;
  amount: number;
}

export interface DistributionItem {
  condominoId: string;
  condominoName: string;
  millesimi: number;
  totalDue: number;
  totalPaid: number;
  totalUnpaid: number;
}

export function useDistribution(
  buildingId: string,
  year: number | null,
): { distribution: DistributionItem[]; loading: boolean } {
  const [distribution, setDistribution] = useState<DistributionItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (year === null) {
      setDistribution([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api<DistributionItem[]>(`/balance-sheets/distribution/${buildingId}/${String(year)}`);
      setDistribution(res);
    } catch {
      toast.error('Errore nel caricamento della ripartizione');
    } finally {
      setLoading(false);
    }
  }, [buildingId, year]);

  useEffect(() => {
    void load();
  }, [load]);

  return { distribution, loading };
}

export function ExpenseChartCard({
  categories,
  total,
}: {
  categories: (ExpenseCategory & { percentage: number })[];
  total: number;
}): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-baseline justify-between mb-6">
          <h3 className="text-base sm:text-lg font-semibold">Totale Spese</h3>
          <span className="text-xl sm:text-2xl font-bold font-mono">{fmt(total)}</span>
        </div>
        <div className="space-y-5">
          {categories.map((cat, i) => (
            <div key={cat.category}>
              <div className="flex justify-between items-center mb-1.5 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: COLORS[i % COLORS.length] }}
                  />
                  <span className="text-sm truncate">{cat.category}</span>
                </div>
                <span className="text-sm font-mono font-medium shrink-0">{fmt(cat.amount)}</span>
              </div>
              <Progress value={cat.percentage} className="h-2" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function CategoryBreakdownCard({
  categories,
  total,
}: {
  categories: (ExpenseCategory & { percentage: number })[];
  total: number;
}): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        <h3 className="text-base sm:text-lg font-semibold mb-6">Distribuzione per Categoria</h3>
        <div className="space-y-2">
          {categories.map((cat) => (
            <div key={cat.category} className="flex items-center justify-between border-b pb-2 last:border-b-0 gap-2">
              <span className="text-sm truncate">{cat.category}</span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-mono">{fmt(cat.amount)}</span>
                <span className="text-xs font-mono text-muted-foreground w-10 text-right">{cat.percentage}%</span>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 font-semibold gap-2">
            <span className="text-sm">Totale</span>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-sm font-mono">{fmt(total)}</span>
              <span className="text-xs font-mono w-10 text-right">100%</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const DISTRIBUTION_COLUMNS: DataListColumn<DistributionItem>[] = [
  { header: 'Condomino', cell: (c) => <span className="font-medium">{c.condominoName}</span> },
  {
    header: 'Millesimi',
    cell: (c) => <span className="font-mono">{c.millesimi}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Totale Dovuto',
    cell: (c) => <span className="font-mono">{fmt(c.totalDue)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Pagato',
    cell: (c) => <span className="font-mono text-emerald-600">{fmt(c.totalPaid)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Residuo',
    cell: (c) => (
      <span className={cn('font-mono', c.totalUnpaid > 0 ? 'text-red-500' : 'text-emerald-600')}>
        {fmt(c.totalUnpaid)}
      </span>
    ),
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

function renderDistributionMobile(c: DistributionItem): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold flex-1 min-w-0 truncate">{c.condominoName}</p>
        <span className="font-mono text-xs text-muted-foreground shrink-0">{c.millesimi} mil.</span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <p className="text-muted-foreground">Dovuto</p>
          <p className="font-mono">{fmt(c.totalDue)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Pagato</p>
          <p className="font-mono text-emerald-600">{fmt(c.totalPaid)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Residuo</p>
          <p className={cn('font-mono', c.totalUnpaid > 0 ? 'text-red-500' : 'text-emerald-600')}>
            {fmt(c.totalUnpaid)}
          </p>
        </div>
      </div>
    </>
  );
}

export function CondominoDistributionTable({ items }: { items: DistributionItem[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base sm:text-lg">Ripartizione per Condomino</CardTitle>
      </CardHeader>
      <CardContent>
        <DataList
          data={items}
          columns={DISTRIBUTION_COLUMNS}
          rowKey={(c) => c.condominoId}
          renderMobile={renderDistributionMobile}
        />
      </CardContent>
    </Card>
  );
}
