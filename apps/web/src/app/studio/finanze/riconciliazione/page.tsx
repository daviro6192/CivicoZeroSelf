'use client';

import { type ReactElement, Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, Scale, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { PlanGate } from '@/components/shared/plan-gate';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import type { ReconciliationDashboardDto, ConfirmMatchLineDto } from '@civicozero/shared/dto/finance';
import { MovementCard } from './_movement-card';
import { fmtEUR } from './_lib';

interface BuildingOption {
  id: string;
  name: string;
}

function useBuildings(): BuildingOption[] {
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  useEffect(() => {
    api<{ data: BuildingOption[] }>('/buildings?limit=100')
      .then((r) => {
        setBuildings(r.data);
      })
      .catch(() => {});
  }, []);
  return buildings;
}

function DocumentsColumn({ dashboard }: { dashboard: ReconciliationDashboardDto }): ReactElement {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4" />
            Fatture non matchate
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {dashboard.unmatchedInvoices.map((invoice) => (
            <div key={invoice.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
              <span className="min-w-0 truncate">
                {invoice.number} · {invoice.supplierName}
                <span className="block text-xs text-muted-foreground">
                  {new Date(invoice.issueDate).toLocaleDateString('it-IT')}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">{fmtEUR(invoice.residual)}</span>
            </div>
          ))}
          {dashboard.unmatchedInvoices.length === 0 && (
            <p className="py-2 text-xs text-muted-foreground">Nessuna fattura in attesa</p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Rate aperte</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {dashboard.openRates.slice(0, 20).map((rate) => (
            <div key={rate.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
              <span className="min-w-0 truncate">{rate.label}</span>
              <span className="shrink-0 tabular-nums">{fmtEUR(rate.residual)}</span>
            </div>
          ))}
          {dashboard.openRates.length === 0 && (
            <p className="py-2 text-xs text-muted-foreground">Nessuna rata aperta</p>
          )}
          {dashboard.openRates.length > 20 && (
            <p className="py-2 text-xs text-muted-foreground">+{dashboard.openRates.length - 20} altre rate aperte</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function RiconciliazionePageInner(): ReactElement {
  const searchParams = useSearchParams();
  const urlBuildingId = searchParams.get('buildingId') ?? '';
  const buildings = useBuildings();
  const [selectedBuilding, setSelectedBuilding] = useState(urlBuildingId);
  const [dashboard, setDashboard] = useState<ReconciliationDashboardDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!selectedBuilding && buildings.length > 0) {
      setSelectedBuilding(buildings[0]?.id ?? '');
    }
  }, [buildings, selectedBuilding]);

  const load = useCallback(async () => {
    if (!selectedBuilding) {
      return;
    }
    setLoading(true);
    try {
      setDashboard(await api<ReconciliationDashboardDto>(`/reconciliation?buildingId=${selectedBuilding}`));
    } catch {
    } finally {
      setLoading(false);
    }
  }, [selectedBuilding]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirm = async (movementId: string, matches: ConfirmMatchLineDto[]): Promise<void> => {
    setConfirming(true);
    try {
      await api('/reconciliation/confirm', { method: 'POST', body: JSON.stringify({ movementId, matches }) });
      toast.success('Riconciliazione confermata');
      setExpandedId(null);
      await load();
    } catch {
    } finally {
      setConfirming(false);
    }
  };

  return (
    <PlanGate feature="la gestione finanziaria" module="moduleFinance">
      <div>
        <PageHeader
          title="Riconciliazione"
          description="Accoppia i movimenti bancari con fatture e rate, con conferma manuale"
          breadcrumbs={[{ label: 'Finanze', href: '/studio/finanze' }, { label: 'Riconciliazione' }]}
        />
        <div className="mb-6 max-w-xs">
          <ComboSelect
            label="Condominio"
            value={selectedBuilding}
            onChange={setSelectedBuilding}
            options={buildings.map((b) => ({ value: b.id, label: b.name }))}
            searchable
            placeholder="Seleziona immobile"
          />
        </div>
        <DashboardBody
          loading={loading}
          dashboard={dashboard}
          expandedId={expandedId}
          confirming={confirming}
          onToggle={(id) => {
            setExpandedId(expandedId === id ? null : id);
          }}
          onConfirm={(movementId, matches) => void confirm(movementId, matches)}
        />
      </div>
    </PlanGate>
  );
}

function DashboardBody({
  loading,
  dashboard,
  expandedId,
  confirming,
  onToggle,
  onConfirm,
}: {
  loading: boolean;
  dashboard: ReconciliationDashboardDto | null;
  expandedId: string | null;
  confirming: boolean;
  onToggle: (id: string) => void;
  onConfirm: (movementId: string, matches: ConfirmMatchLineDto[]) => void;
}): ReactElement {
  if (loading || !dashboard) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-3">
        {dashboard.movements.map((item) => (
          <MovementCard
            key={item.movement.id}
            item={item}
            expanded={expandedId === item.movement.id}
            confirming={confirming}
            invoices={dashboard.unmatchedInvoices}
            rates={dashboard.openRates}
            onToggle={() => {
              onToggle(item.movement.id);
            }}
            onConfirm={(matches) => {
              onConfirm(item.movement.id, matches);
            }}
          />
        ))}
        {dashboard.movements.length === 0 && (
          <EmptyState
            icon={Scale}
            title="Nessun movimento da riconciliare"
            description="Importa gli estratti conto dalla sezione Banca per popolare la coda."
          />
        )}
      </div>
      <DocumentsColumn dashboard={dashboard} />
    </div>
  );
}

export default function RiconciliazionePage(): ReactElement {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <RiconciliazionePageInner />
    </Suspense>
  );
}
