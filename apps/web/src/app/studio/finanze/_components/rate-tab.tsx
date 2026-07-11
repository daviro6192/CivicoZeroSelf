'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2, Receipt, Calculator, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { DataList } from '@/components/shared/data-list';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { api } from '@/lib/api-client';
import { RegisterPaymentDialog } from './register-payment-dialog';
import { buildRateColumns, renderRateMobile, type RateItem } from './rate-tab-columns';
import { RatePeriodSelector } from './rate-period-selector';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

interface RateFilters extends Record<string, string | undefined> {
  buildingId: string;
  year: string;
  quarter: string;
}

function RateSummary({ total, paid, pct }: { total: number; paid: number; pct: number }): ReactElement {
  return (
    <Card className="mb-8">
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Totale da Incassare</p>
            <p className="text-xl font-bold font-mono">{fmt(total)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">Incassato</p>
            <p className="text-xl font-bold font-mono text-emerald-600">{fmt(paid)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-2">Percentuale Incasso</p>
            <div className="flex items-center gap-3">
              <Progress value={pct} className="flex-1 h-3" />
              <span className="text-sm font-mono font-semibold">{pct}%</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface RateTabProps {
  selectedBuilding: string;
  onSwitchTab?: (tab: string) => void;
}

function isMissingBalanceSheetError(err: unknown): boolean {
  return (
    typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === 'NO_BALANCE_SHEET'
  );
}

interface GenerateRatesArgs {
  buildingId: string;
  year: string;
  quarter: string;
  reload: () => Promise<void>;
  onSwitchTab?: (tab: string) => void;
}

async function generateRates({ buildingId, year, quarter, reload, onSwitchTab }: GenerateRatesArgs): Promise<void> {
  try {
    const created = await api<unknown[]>(`/rates/generate/${buildingId}`, {
      method: 'POST',
      body: JSON.stringify({ year: Number(year), quarter }),
      silent: true,
    });
    toast.success(`${String(created.length)} rate generate per ${quarter} ${year}`);
    await reload();
  } catch (err) {
    if (isMissingBalanceSheetError(err) && onSwitchTab) {
      toast.error(
        `Manca il bilancio preventivo per l'anno ${year}. Caricalo nella tab Bilanci prima di generare le rate.`,
        {
          action: {
            label: 'Vai a Bilanci',
            onClick: () => {
              onSwitchTab('preventivi');
            },
          },
          duration: 10000,
        },
      );
      return;
    }
    throw err;
  }
}

async function calculateInterest(buildingId: string, reload: () => Promise<void>): Promise<void> {
  try {
    const result = await api<{ updated: number }>(`/rates/interest/${buildingId}`, { method: 'POST' });
    toast.success(`Interessi ricalcolati su ${String(result.updated)} rate`);
    await reload();
  } catch {}
}

function RateActions({
  buildingId,
  year,
  quarter,
  onReload,
  onSwitchTab,
}: {
  buildingId: string;
  year: string;
  quarter: string;
  onReload: () => Promise<void>;
  onSwitchTab?: (tab: string) => void;
}): ReactElement {
  const [busy, setBusy] = useState<'gen' | 'int' | null>(null);
  const handle = async (kind: 'gen' | 'int'): Promise<void> => {
    if (!buildingId) {
      toast.error('Seleziona un immobile');
      return;
    }
    setBusy(kind);
    try {
      if (kind === 'gen') {
        await generateRates({ buildingId, year, quarter, reload: onReload, onSwitchTab });
      } else {
        await calculateInterest(buildingId, onReload);
      }
    } catch {
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={busy !== null}
        onClick={() => {
          void handle('gen');
        }}
      >
        {busy === 'gen' ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Calculator className="h-4 w-4 mr-2" />}
        Genera rate
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={busy !== null}
        onClick={() => {
          void handle('int');
        }}
      >
        {busy === 'int' ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Percent className="h-4 w-4 mr-2" />}
        Calcola interessi mora
      </Button>
    </div>
  );
}

function RateList({
  rates,
  loading,
  setPayTarget,
  pagination,
}: {
  rates: RateItem[];
  loading: boolean;
  setPayTarget: (r: RateItem | null) => void;
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    total: number;
    hasNext: boolean;
    hasPrev: boolean;
    setPage: (p: number) => void;
  };
}): ReactElement {
  const totalAmount = rates.reduce((s, r) => s + r.amount, 0);
  const paidAmount = rates.reduce((s, r) => s + r.paidAmount, 0);
  const paidPct = totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 100) : 0;
  const columns = buildRateColumns(setPayTarget);
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return (
    <>
      <RateSummary total={totalAmount} paid={paidAmount} pct={paidPct} />
      {rates.length === 0 ? (
        <EmptyState icon={Receipt} title="Nessuna rata trovata" />
      ) : (
        <DataList
          data={rates}
          columns={columns}
          rowKey={(r) => r.id}
          renderMobile={(r) => renderRateMobile(r, setPayTarget)}
        />
      )}
      <PaginationControls {...pagination} onPageChange={pagination.setPage} />
    </>
  );
}

export function RateTab({ selectedBuilding, onSwitchTab }: RateTabProps): ReactElement {
  const q = usePaginatedQuery<RateItem, RateFilters>({
    endpoint: '/rates',
    initialFilters: { buildingId: selectedBuilding, year: '', quarter: '' },
    errorMessage: 'Errore nel caricamento delle rate',
  });
  const { data: rates, total, page, limit, totalPages, hasNext, hasPrev, loading, filters, setFilter, setPage } = q;
  const [payTarget, setPayTarget] = useState<RateItem | null>(null);

  useEffect(() => {
    if (filters.buildingId !== selectedBuilding) {
      setFilter('buildingId', selectedBuilding);
    }
  }, [selectedBuilding, filters.buildingId, setFilter]);

  const dialogRate = payTarget
    ? {
        id: payTarget.id,
        condominoName: payTarget.titolariNames,
        amount: payTarget.amount,
        paidAmount: payTarget.paidAmount,
      }
    : null;

  const currentYear = new Date().getFullYear();
  const generationYear = filters.year || String(currentYear);
  const generationQuarter = filters.quarter || 'Q1';

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end sm:justify-between gap-4 mb-6 sm:mb-8">
        <RatePeriodSelector
          year={filters.year}
          onYear={(v): void => {
            setFilter('year', v);
          }}
          quarter={filters.quarter}
          onQuarter={(v): void => {
            setFilter('quarter', v);
          }}
        />
        <RateActions
          buildingId={selectedBuilding}
          year={generationYear}
          quarter={generationQuarter}
          onReload={q.reload}
          onSwitchTab={onSwitchTab}
        />
      </div>
      <RateList
        rates={rates}
        loading={loading}
        setPayTarget={setPayTarget}
        pagination={{ page, limit, totalPages, total, hasNext, hasPrev, setPage }}
      />
      <RegisterPaymentDialog
        rate={dialogRate}
        onClose={() => {
          setPayTarget(null);
        }}
        onPaid={q.reload}
      />
    </div>
  );
}
