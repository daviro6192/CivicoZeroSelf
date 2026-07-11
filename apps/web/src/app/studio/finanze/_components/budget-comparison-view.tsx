'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api-client';

import type { BudgetComparisonResponseDto } from '@civicozero/shared/dto/finance';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

function getDiffColor(diff: number): string {
  if (diff > 0) {
    return 'text-red-500';
  }
  if (diff < 0) {
    return 'text-emerald-600';
  }
  return 'text-muted-foreground';
}

export function useBudgetComparison(
  buildingId: string,
  year: number,
): { comparison: BudgetComparisonResponseDto | null; loading: boolean; reload: () => void } {
  const [comparison, setComparison] = useState<BudgetComparisonResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<BudgetComparisonResponseDto>(`/buildings/${buildingId}/budget?year=${String(year)}`);
      setComparison(res);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId, year]);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback((): void => {
    void load();
  }, [load]);

  return { comparison, loading, reload };
}

type BudgetLine = BudgetComparisonResponseDto['lines'][number];

function SupplierCell({ suppliers }: { suppliers: BudgetLine['suppliers'] }): ReactElement {
  if (suppliers.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }
  const [single] = suppliers;
  if (suppliers.length === 1 && single) {
    return (
      <Link href={`/studio/fornitori/${single.id}`} className="text-primary hover:underline break-words">
        {single.name}
      </Link>
    );
  }
  return (
    <span className="text-muted-foreground" title={suppliers.map((s) => s.name).join(', ')}>
      Multipli ({suppliers.length})
    </span>
  );
}

const BUDGET_COLUMNS: DataListColumn<BudgetLine>[] = [
  { header: 'Voce', cell: (item) => item.category },
  { header: 'Fornitore', cell: (item) => <SupplierCell suppliers={item.suppliers} /> },
  {
    header: 'Preventivo',
    cell: (item) => <span className="font-mono">{fmt(item.budgeted)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Consuntivo',
    cell: (item) => <span className="font-mono">{fmt(item.actual)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Differenza',
    cell: (item) => (
      <span className={cn('font-mono', getDiffColor(item.difference))}>
        {item.difference > 0 ? '+' : ''}
        {fmt(item.difference)}
      </span>
    ),
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

function renderBudgetMobile(item: BudgetLine): ReactElement {
  return (
    <>
      <p className="text-sm font-semibold mb-1 break-words">{item.category}</p>
      <p className="text-xs mb-2">
        <span className="text-muted-foreground">Fornitore: </span>
        <SupplierCell suppliers={item.suppliers} />
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2 text-xs">
        <div className="flex justify-between gap-2 sm:block">
          <p className="text-muted-foreground">Preventivo</p>
          <p className="font-mono">{fmt(item.budgeted)}</p>
        </div>
        <div className="flex justify-between gap-2 sm:block">
          <p className="text-muted-foreground">Consuntivo</p>
          <p className="font-mono">{fmt(item.actual)}</p>
        </div>
        <div className="flex justify-between gap-2 sm:block">
          <p className="text-muted-foreground">Differenza</p>
          <p className={cn('font-mono', getDiffColor(item.difference))}>
            {item.difference > 0 ? '+' : ''}
            {fmt(item.difference)}
          </p>
        </div>
      </div>
    </>
  );
}

function BudgetTable({ comparison }: { comparison: BudgetComparisonResponseDto }): ReactElement {
  return (
    <div className="space-y-4">
      <DataList
        data={comparison.lines}
        columns={BUDGET_COLUMNS}
        rowKey={(item) => item.category}
        renderMobile={renderBudgetMobile}
      />
      <div className="border-t pt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm font-semibold">
        <span>Totale</span>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 font-mono">
          <span className="text-muted-foreground">Prev: {fmt(comparison.totalBudgeted)}</span>
          <span className="text-muted-foreground">Cons: {fmt(comparison.totalActual)}</span>
          <span className={getDiffColor(comparison.totalDifference)}>
            Diff: {comparison.totalDifference > 0 ? '+' : ''}
            {fmt(comparison.totalDifference)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function BudgetComparisonBlock({
  loading,
  comparison,
  year,
}: {
  loading: boolean;
  comparison: BudgetComparisonResponseDto | null;
  year: number;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!comparison || comparison.lines.length === 0) {
    return (
      <div className="p-4 rounded-md border bg-muted/40 text-sm text-muted-foreground">
        Nessun dato di confronto disponibile per l'anno {String(year)}.
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Confronto preventivo vs consuntivo · anno {String(year)}</p>
      <BudgetTable comparison={comparison} />
    </div>
  );
}
