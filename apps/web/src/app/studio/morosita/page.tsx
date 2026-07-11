'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Users, Euro, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { SearchBar } from '@/components/shared/search-bar';
import { PlanGate } from '@/components/shared/plan-gate';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import { api } from '@/lib/api-client';

import type { DelinquencyResponseDto, DelinquencySummaryDto } from '@civicozero/shared/dto/delinquency';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { BuildingDelinquencyChart } from './_components';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

interface DelinquencyFilters extends Record<string, string | undefined> {
  buildingId: string;
  status: string;
}

function mapStatusLabel(status: string): string {
  if (status === 'critical') {
    return 'critico';
  }
  if (status === 'delinquent') {
    return 'moroso';
  }
  return 'in_scadenza';
}

function DelinquencyFiltersBar({
  search,
  onSearch,
  status,
  onStatus,
  buildingId,
  onBuildingId,
  buildings,
}: {
  search: string;
  onSearch: (v: string) => void;
  status: string;
  onStatus: (v: string) => void;
  buildingId: string;
  onBuildingId: (v: string) => void;
  buildings: { id: string; name: string }[];
}): ReactElement {
  return (
    <FiltersBar
      search={<SearchBar value={search} onChange={onSearch} placeholder="Cerca condomino..." />}
      filters={
        <>
          <ComboSelect
            value={status}
            onChange={onStatus}
            options={[
              { value: 'all', label: 'Tutti gli stati' },
              { value: 'overdue', label: 'In scadenza' },
              { value: 'delinquent', label: 'Moroso' },
              { value: 'critical', label: 'Critico' },
            ]}
            placeholder="Tutti gli stati"
            className="w-full sm:w-[200px]"
          />
          <ComboSelect
            value={buildingId}
            onChange={onBuildingId}
            options={[
              { value: 'all', label: 'Tutti gli immobili' },
              ...buildings.map((b) => ({ value: b.id, label: b.name })),
            ]}
            searchable
            placeholder="Tutti gli immobili"
            className="w-full sm:w-[200px]"
          />
        </>
      }
    />
  );
}

const DELINQUENCY_COLUMNS: DataListColumn<DelinquencyResponseDto>[] = [
  { header: 'Condomino', cell: (d) => <span className="font-medium">{d.condominoName}</span> },
  { header: 'Immobile', cell: (d) => d.buildingName },
  { header: 'Importo', cell: (d) => <span className="font-mono text-red-500">{fmt(d.totalOwed)}</span> },
  { header: 'Mesi Ritardo', cell: (d) => d.monthsOverdue },
  { header: 'Stato', cell: (d) => <StatusBadge status={mapStatusLabel(d.status)} /> },
];

function renderDelinquencyMobile(d: DelinquencyResponseDto): ReactElement {
  return (
    <>
      <StatusBadge status={mapStatusLabel(d.status)} className="mb-1.5" />
      <p className="text-sm font-semibold break-words">{d.condominoName}</p>
      <p className="text-xs text-muted-foreground truncate mt-0.5">{d.buildingName}</p>
      <div className="flex items-center justify-between mt-3 text-xs">
        <span className="font-mono text-red-500 font-semibold">{fmt(d.totalOwed)}</span>
        <span className="text-muted-foreground">{d.monthsOverdue} mesi</span>
      </div>
    </>
  );
}

function DelinquencyTable({
  items,
  onRowClick,
}: {
  items: DelinquencyResponseDto[];
  onRowClick: (id: string) => void;
}): ReactElement {
  return (
    <DataList
      data={items}
      columns={DELINQUENCY_COLUMNS}
      rowKey={(d) => d.id}
      onRowClick={(d) => {
        onRowClick(d.id);
      }}
      renderMobile={renderDelinquencyMobile}
    />
  );
}

function useSummary(): DelinquencySummaryDto[] {
  const [summary, setSummary] = useState<DelinquencySummaryDto[]>([]);
  const load = useCallback(async () => {
    try {
      const res = await api<DelinquencySummaryDto[]>('/delinquencies/summary');
      setSummary(res);
    } catch {}
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return summary;
}

function DelinquencyListSection({
  loading,
  items,
  total,
  page,
  limit,
  totalPages,
  hasNext,
  hasPrev,
  onPageChange,
  onRowClick,
}: {
  loading: boolean;
  items: DelinquencyResponseDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  onPageChange: (p: number) => void;
  onRowClick: (id: string) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return (
    <>
      <DelinquencyTable items={items} onRowClick={onRowClick} />
      <PaginationControls
        page={page}
        totalPages={totalPages}
        total={total}
        limit={limit}
        hasNext={hasNext}
        hasPrev={hasPrev}
        onPageChange={onPageChange}
      />
    </>
  );
}

export default function DelinquencyPage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildingOptions();
  const summary = useSummary();
  const {
    data: items,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    loading,
    search,
    filters,
    setSearch,
    setFilter,
    setPage,
  } = usePaginatedQuery<DelinquencyResponseDto, DelinquencyFilters>({
    endpoint: '/delinquencies',
    initialFilters: { buildingId: 'all', status: 'all' },
    errorMessage: 'Errore nel caricamento delle morosità',
  });

  const totalAmount = items.reduce((sum, d) => sum + d.totalOwed, 0);
  const criticalCount = items.filter((d) => d.status === 'critical').length;

  return (
    <PlanGate feature="la gestione morosità" module="moduleDelinquency">
      <div>
        <PageHeader title="Morosità" description={`${String(total)} morosità totali`} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatCard icon={Euro} label="Totale Morosità" value={fmt(totalAmount)} />
          <StatCard icon={Users} label="Condomini Morosi" value={total} />
          <StatCard icon={AlertTriangle} label="Casi Critici" value={criticalCount} />
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Elenco Morosità</CardTitle>
          </CardHeader>
          <CardContent>
            <DelinquencyFiltersBar
              search={search}
              onSearch={setSearch}
              status={filters.status}
              onStatus={(v) => {
                setFilter('status', v);
              }}
              buildingId={filters.buildingId}
              onBuildingId={(v) => {
                setFilter('buildingId', v);
              }}
              buildings={buildings}
            />
            <DelinquencyListSection
              loading={loading}
              items={items}
              total={total}
              page={page}
              limit={limit}
              totalPages={totalPages}
              hasNext={hasNext}
              hasPrev={hasPrev}
              onPageChange={setPage}
              onRowClick={(id) => {
                router.push(`/studio/morosita/${id}`);
              }}
            />
          </CardContent>
        </Card>

        <BuildingDelinquencyChart summaries={summary} />
      </div>
    </PlanGate>
  );
}
