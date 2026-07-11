'use client';

import { type ReactElement, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { BalanceSheetDetailTable } from './balance-sheet-detail-table';
import {
  type DistributionItem,
  ExpenseChartCard,
  CategoryBreakdownCard,
  CondominoDistributionTable,
} from './ripartizione-views';
import type { SelectedBalanceSheet } from '@/hooks/use-selected-balance-sheet';

interface BalanceSheetViewProps {
  selected: SelectedBalanceSheet;
  distribution: DistributionItem[];
  distributionLoading: boolean;
}

export function BalanceSheetView({ selected, distribution, distributionLoading }: BalanceSheetViewProps): ReactElement {
  const isDraft = !selected.lockedAt;
  const total = selected.total;
  const categories = useMemo(
    () =>
      selected.lines.map((l) => ({
        category: l.category,
        amount: l.amount,
        percentage: total > 0 ? Math.round((l.amount / total) * 100) : 0,
      })),
    [selected.lines, total],
  );
  const showDistribution = selected.type === 'consuntivo';

  return (
    <div className="space-y-6">
      {isDraft && (
        <div className="p-3 rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-sm">
          Anteprima su bozza non approvata. I valori cambieranno se modifichi il consuntivo o lo blocchi in assemblea.
        </div>
      )}
      <BalanceSheetDetailTable sheet={selected} />
      {showDistribution && (
        <DistributionSection
          categories={categories}
          total={total}
          distribution={distribution}
          loading={distributionLoading}
        />
      )}
    </div>
  );
}

function DistributionSection({
  categories,
  total,
  distribution,
  loading,
}: {
  categories: { category: string; amount: number; percentage: number }[];
  total: number;
  distribution: DistributionItem[];
  loading: boolean;
}): ReactElement {
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ExpenseChartCard categories={categories} total={total} />
        <CategoryBreakdownCard categories={categories} total={total} />
      </div>
      {loading && (
        <div className="flex justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}
      {!loading && distribution.length > 0 && <CondominoDistributionTable items={distribution} />}
    </>
  );
}
