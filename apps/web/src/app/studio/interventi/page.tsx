'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Plus, Wrench, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { MaintenanceTable } from './_components';

interface MaintenanceFilters extends Record<string, string | undefined> {
  status: string;
  buildingId: string;
  kind: string;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'Tutti gli stati' },
  { value: 'in_attesa', label: 'In Attesa' },
  { value: 'programmata', label: 'Programmato' },
  { value: 'in_corso', label: 'In Corso' },
  { value: 'completato', label: 'Completato' },
];

function MaintenanceFiltersBar({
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
      search={<SearchBar value={search} onChange={onSearch} placeholder="Cerca intervento..." />}
      filters={
        <>
          <ComboSelect
            value={status}
            onChange={onStatus}
            options={STATUS_OPTIONS}
            placeholder="Tutti gli stati"
            className="shrink-0 w-[170px]"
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
            className="shrink-0 w-[200px]"
          />
        </>
      }
    />
  );
}

export default function MaintenancePage(): ReactElement {
  const buildings = useBuildingOptions();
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
  } = usePaginatedQuery<MaintenanceResponseDto, MaintenanceFilters>({
    endpoint: '/maintenances',
    initialFilters: { status: 'all', buildingId: 'all', kind: 'intervento' },
    errorMessage: 'Errore nel caricamento degli interventi',
  });

  return (
    <div>
      <PageHeader
        title="Interventi"
        description="Gestione interventi"
        actions={
          <div className="flex gap-2">
            <Link href="/studio/interventi/import">
              <Button variant="outline">
                <Upload className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Importa da file</span>
                <span className="sm:hidden">Importa</span>
              </Button>
            </Link>
            <Link href="/studio/interventi/nuovo">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Nuovo intervento</span>
                <span className="sm:hidden">Nuovo</span>
              </Button>
            </Link>
          </div>
        }
      />
      <MaintenanceFiltersBar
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
      {maintenances.length === 0 ? (
        <EmptyState icon={Wrench} title="Nessuna manutenzione trovata" />
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}
