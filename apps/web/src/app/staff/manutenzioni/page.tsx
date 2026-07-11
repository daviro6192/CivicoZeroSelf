'use client';

import { type ReactElement } from 'react';
import { Wrench } from 'lucide-react';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { Badge } from '@/components/ui/badge';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';

interface StaffMaintenanceFilters extends Record<string, string | undefined> {
  status: string;
}

const PRIORITY_VARIANT: Record<string, 'destructive' | 'warning' | 'default'> = {
  alta: 'destructive',
  media: 'warning',
  bassa: 'default',
};

function MaintenanceFilters({
  search,
  onSearch,
  status,
  onStatus,
}: {
  search: string;
  onSearch: (v: string) => void;
  status: string;
  onStatus: (v: string) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-3 mb-6">
      <SearchBar value={search} onChange={onSearch} placeholder="Cerca manutenzione..." className="w-64" />
      <ComboSelect
        value={status}
        onChange={onStatus}
        options={[
          { value: 'all', label: 'Tutti gli stati' },
          { value: 'completato', label: 'Completato' },
          { value: 'in_corso', label: 'In Corso' },
          { value: 'programmata', label: 'Programmata' },
          { value: 'in_attesa', label: 'In Attesa' },
        ]}
        placeholder="Tutti gli stati"
        className="w-48"
      />
    </div>
  );
}

function fmtCost(c: number | null | undefined): string {
  return (c ?? 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

function fmtDate(m: MaintenanceResponseDto): string {
  return m.scheduledDate ?? new Date(m.createdAt).toLocaleDateString('it-IT');
}

const MAINTENANCE_COLUMNS: DataListColumn<MaintenanceResponseDto>[] = [
  { header: 'Titolo', cell: (m) => <span className="font-medium text-gray-800">{m.title}</span> },
  { header: 'Immobile', cell: (m) => m.buildingName },
  { header: 'Fornitore', cell: (m) => m.supplierName ?? <span className="text-gray-400">Non assegnato</span> },
  { header: 'Categoria', cell: (m) => <Badge variant="primary">{m.category}</Badge> },
  {
    header: 'Priorità',
    cell: (m) => (
      <Badge variant={PRIORITY_VARIANT[m.priority] ?? 'default'}>
        {m.priority.charAt(0).toUpperCase() + m.priority.slice(1)}
      </Badge>
    ),
  },
  { header: 'Stato', cell: (m) => <StatusBadge status={m.status} /> },
  { header: 'Data', cell: (m) => fmtDate(m) },
  { header: 'Costo', cell: (m) => <span className="font-mono">{fmtCost(m.cost)}</span> },
];

function MaintenanceMobileCard({ m }: { m: MaintenanceResponseDto }): ReactElement {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{m.title}</p>
          <p className="text-xs text-muted-foreground truncate">{m.buildingName}</p>
        </div>
        <span className="font-mono text-sm shrink-0">{fmtCost(m.cost)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="primary">{m.category}</Badge>
        <Badge variant={PRIORITY_VARIANT[m.priority] ?? 'default'}>
          {m.priority.charAt(0).toUpperCase() + m.priority.slice(1)}
        </Badge>
        <StatusBadge status={m.status} />
      </div>
      <p className="text-xs text-muted-foreground">
        {m.supplierName ?? 'Non assegnato'} - {fmtDate(m)}
      </p>
    </div>
  );
}

function MaintenanceTable({ items }: { items: MaintenanceResponseDto[] }): ReactElement {
  if (items.length === 0) {
    return <EmptyState icon={Wrench} title="Nessuna manutenzione trovata" description="Prova a modificare i filtri." />;
  }
  return (
    <DataList
      data={items}
      columns={MAINTENANCE_COLUMNS}
      renderMobile={(m) => <MaintenanceMobileCard m={m} />}
      rowKey={(m) => m.id}
    />
  );
}

export default function StaffMaintenancePage(): ReactElement {
  const {
    data: maintenances,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    search,
    filters,
    setSearch,
    setFilter,
    setPage,
  } = usePaginatedQuery<MaintenanceResponseDto, StaffMaintenanceFilters>({
    endpoint: '/maintenances',
    initialFilters: { status: 'all' },
    errorMessage: 'Errore nel caricamento delle manutenzioni',
  });

  return (
    <div>
      <PageHeader title="Manutenzioni" description={`${String(total)} manutenzioni totali`} />
      <MaintenanceFilters
        search={search}
        onSearch={setSearch}
        status={filters.status}
        onStatus={(v) => {
          setFilter('status', v);
        }}
      />
      <MaintenanceTable items={maintenances} />
      <PaginationControls
        page={page}
        totalPages={totalPages}
        total={total}
        limit={limit}
        hasNext={hasNext}
        hasPrev={hasPrev}
        onPageChange={setPage}
      />
    </div>
  );
}
