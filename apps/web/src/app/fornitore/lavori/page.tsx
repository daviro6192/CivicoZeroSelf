'use client';

import { type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { Wrench } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { Badge } from '@/components/ui/badge';
import { ComboSelect } from '@/components/ui/combo-select';
import { SearchBar } from '@/components/shared/search-bar';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';

interface JobFilters extends Record<string, string | undefined> {
  status: string;
}

const PRIORITY_VARIANT: Record<string, 'destructive' | 'warning' | 'default'> = {
  alta: 'destructive',
  media: 'warning',
  bassa: 'default',
};

function JobFiltersBar({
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
      <SearchBar value={search} onChange={onSearch} placeholder="Cerca lavoro..." className="w-64" />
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

function fmtJobCost(c: number | null | undefined): string {
  return (c ?? 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

function fmtJobDate(j: MaintenanceResponseDto): string {
  return j.scheduledDate ?? j.createdAt.slice(0, 10);
}

const JOB_COLUMNS: DataListColumn<MaintenanceResponseDto>[] = [
  { header: 'Titolo', cell: (j) => <span className="font-medium text-gray-800">{j.title}</span> },
  { header: 'Immobile', cell: (j) => j.buildingName },
  { header: 'Stato', cell: (j) => <StatusBadge status={j.status} /> },
  {
    header: 'Priorità',
    cell: (j) => (
      <Badge variant={PRIORITY_VARIANT[j.priority] ?? 'default'}>
        {j.priority.charAt(0).toUpperCase() + j.priority.slice(1)}
      </Badge>
    ),
  },
  { header: 'Data', cell: (j) => fmtJobDate(j) },
  { header: 'Costo', cell: (j) => <span className="font-mono">{fmtJobCost(j.cost)}</span> },
];

function JobMobileCard({ j }: { j: MaintenanceResponseDto }): ReactElement {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{j.title}</p>
          <p className="text-xs text-muted-foreground truncate">{j.buildingName}</p>
        </div>
        <span className="font-mono text-sm shrink-0">{fmtJobCost(j.cost)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={j.status} />
        <Badge variant={PRIORITY_VARIANT[j.priority] ?? 'default'}>
          {j.priority.charAt(0).toUpperCase() + j.priority.slice(1)}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">{fmtJobDate(j)}</p>
    </div>
  );
}

function JobTable({ items }: { items: MaintenanceResponseDto[] }): ReactElement {
  const router = useRouter();
  if (items.length === 0) {
    return <EmptyState icon={Wrench} title="Nessun lavoro trovato" description="Prova a modificare i filtri." />;
  }
  return (
    <DataList
      data={items}
      columns={JOB_COLUMNS}
      renderMobile={(j) => <JobMobileCard j={j} />}
      rowKey={(j) => j.id}
      onRowClick={(j) => {
        router.push(`/fornitore/lavori/${j.id}`);
      }}
    />
  );
}

export default function SupplierJobsPage(): ReactElement {
  const {
    data: myJobs,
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
  } = usePaginatedQuery<MaintenanceResponseDto, JobFilters>({
    endpoint: '/maintenances',
    initialFilters: { status: 'all' },
    errorMessage: 'Errore nel caricamento dei lavori',
  });

  return (
    <div>
      <PageHeader title="I Miei Lavori" description={`${String(total)} lavori totali`} />
      <JobFiltersBar
        search={search}
        onSearch={setSearch}
        status={filters.status}
        onStatus={(v) => {
          setFilter('status', v);
        }}
      />
      <JobTable items={myJobs} />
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
