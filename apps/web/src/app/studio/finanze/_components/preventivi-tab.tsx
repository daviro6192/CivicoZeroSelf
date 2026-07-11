'use client';

import { type ReactElement, useState, useMemo } from 'react';
import Link from 'next/link';
import { Loader2, FileSpreadsheet, Plus, Upload, Sparkles, GitCompare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import { AiBalanceSummaryTrigger } from '@/components/shared/ai-balance-summary-trigger';
import { BalanceSheetLockButton } from '@/components/shared/balance-sheet-lock-button';
import { BalanceSheetExportButton } from '@/components/shared/balance-sheet-export-button';
import { useBalanceSheetId } from '@/hooks/use-balance-sheet-id';
import { useSelectedBalanceSheet } from '@/hooks/use-selected-balance-sheet';
import { BalanceSheetCreateDialog } from './balance-sheet-create-dialog';
import { useBalanceSheets } from './balance-sheets-sections';
import { BalanceSheetChips, useBsidChipSync, toOptions, type BalanceSheetOption } from './balance-sheet-chips';
import { useDistribution } from './ripartizione-views';
import { BalanceSheetView } from './balance-sheet-view';
import { BudgetComparisonBlock, useBudgetComparison } from './budget-comparison-view';

interface PreventiviTabProps {
  selectedBuilding: string;
  year?: number;
}

function Toolbar({
  selectedBuilding,
  activeId,
  activeKind,
  showComparison,
  onToggleComparison,
  onOpenCreate,
  onChangedLock,
}: {
  selectedBuilding: string;
  activeId: string | null;
  activeKind: 'preventivo' | 'consuntivo';
  showComparison: boolean;
  onToggleComparison: () => void;
  onOpenCreate: () => void;
  onChangedLock: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button
        variant={showComparison ? 'default' : 'outline'}
        size="sm"
        onClick={onToggleComparison}
        title="Confronto preventivo vs consuntivo per anno"
      >
        <GitCompare className="h-4 w-4 mr-1" /> Confronto
      </Button>
      <Button variant="outline" size="sm" onClick={onOpenCreate}>
        <Plus className="h-4 w-4 mr-1" /> Nuovo
      </Button>
      <Button variant="outline" size="sm" asChild>
        <Link href="/studio/finanze/import-bilancio">
          <Upload className="h-4 w-4 mr-1" /> Importa
        </Link>
      </Button>
      <Button variant="outline" size="sm" asChild>
        <Link href={`/studio/finanze/import-bilancio-ai?buildingId=${selectedBuilding}`}>
          <Sparkles className="h-4 w-4 mr-1" /> Import AI
        </Link>
      </Button>
      <BalanceSheetExportButton balanceSheetId={activeId} buildingId={selectedBuilding} />
      <BalanceSheetLockButton balanceSheetId={activeId} onChanged={onChangedLock} />
      <AiBalanceSummaryTrigger buildingId={selectedBuilding} balanceSheetId={activeId} kind={activeKind} size="sm" />
    </div>
  );
}

function EmptyTab({ onOpenCreate, dialog }: { onOpenCreate: () => void; dialog: ReactElement }): ReactElement {
  return (
    <>
      <EmptyState
        icon={FileSpreadsheet}
        title="Nessun bilancio"
        description="Crea un preventivo o consuntivo per iniziare."
        actionLabel="Crea bilancio"
        onAction={onOpenCreate}
      />
      {dialog}
    </>
  );
}

function usePreventiviState(
  selectedBuilding: string,
  year?: number,
): {
  effectiveYear: number;
  allOptions: BalanceSheetOption[];
  setBsid: (id: string) => void;
  selected: ReturnType<typeof useSelectedBalanceSheet>;
  activeId: string | null;
  activeKind: 'preventivo' | 'consuntivo';
  comparisonYear: number;
  comparison: ReturnType<typeof useBudgetComparison>;
  distribution: ReturnType<typeof useDistribution>;
  reloadAll: () => void;
} {
  const effectiveYear = year ?? new Date().getFullYear();
  const sheets = useBalanceSheets(selectedBuilding);
  const allOptions = useMemo(() => toOptions([...sheets.drafts, ...sheets.approved]), [sheets.drafts, sheets.approved]);
  const setBsid = useBsidChipSync(selectedBuilding, allOptions);
  const selected = useSelectedBalanceSheet();
  const preventivoId = useBalanceSheetId(selectedBuilding, effectiveYear, 'preventivo');
  const activeId = selected?.id ?? preventivoId;
  const activeKind: 'preventivo' | 'consuntivo' = selected?.type ?? 'preventivo';
  const comparisonYear = selected?.year ?? effectiveYear;
  const comparison = useBudgetComparison(selectedBuilding, comparisonYear);
  const distribution = useDistribution(selectedBuilding, selected?.type === 'consuntivo' ? selected.year : null);
  const reloadAll = (): void => {
    comparison.reload();
    sheets.reload();
  };
  return {
    effectiveYear,
    allOptions,
    setBsid,
    selected,
    activeId,
    activeKind,
    comparisonYear,
    comparison,
    distribution,
    reloadAll,
  };
}

export function PreventiviTab({ selectedBuilding, year }: PreventiviTabProps): ReactElement {
  const state = usePreventiviState(selectedBuilding, year);
  const [createOpen, setCreateOpen] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const openCreate = (): void => {
    setCreateOpen(true);
  };

  const dialog = (
    <BalanceSheetCreateDialog
      buildingId={selectedBuilding}
      defaultYear={state.effectiveYear}
      open={createOpen}
      onOpenChange={setCreateOpen}
      onCreated={state.reloadAll}
    />
  );

  if (state.allOptions.length === 0) {
    return <EmptyTab onOpenCreate={openCreate} dialog={dialog} />;
  }

  return (
    <div className="space-y-4">
      <Toolbar
        selectedBuilding={selectedBuilding}
        activeId={state.activeId}
        activeKind={state.activeKind}
        showComparison={showComparison}
        onToggleComparison={(): void => {
          setShowComparison((v) => !v);
        }}
        onOpenCreate={openCreate}
        onChangedLock={state.reloadAll}
      />
      <BalanceSheetChips options={state.allOptions} value={state.selected?.id ?? null} onChange={state.setBsid} />
      <MainContent
        showComparison={showComparison}
        compLoading={state.comparison.loading}
        comparison={state.comparison.comparison}
        comparisonYear={state.comparisonYear}
        selected={state.selected}
        distribution={state.distribution.distribution}
        distLoading={state.distribution.loading}
      />
      {dialog}
    </div>
  );
}

function MainContent({
  showComparison,
  compLoading,
  comparison,
  comparisonYear,
  selected,
  distribution,
  distLoading,
}: {
  showComparison: boolean;
  compLoading: boolean;
  comparison: Parameters<typeof BudgetComparisonBlock>[0]['comparison'];
  comparisonYear: number;
  selected: ReturnType<typeof useSelectedBalanceSheet>;
  distribution: ReturnType<typeof useDistribution>['distribution'];
  distLoading: boolean;
}): ReactElement {
  if (showComparison) {
    return <BudgetComparisonBlock loading={compLoading} comparison={comparison} year={comparisonYear} />;
  }
  if (!selected) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return <BalanceSheetView selected={selected} distribution={distribution} distributionLoading={distLoading} />;
}
