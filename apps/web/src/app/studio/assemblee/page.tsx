'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Gavel, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PlanGate } from '@/components/shared/plan-gate';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { AssembliesTable } from './_components';

interface AssemblyFilters extends Record<string, string | undefined> {
  buildingId: string;
  status: string;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'Tutti gli stati' },
  { value: 'bozza', label: 'Bozza' },
  { value: 'convocata', label: 'Convocata' },
  { value: 'in_corso', label: 'In Corso' },
  { value: 'conclusa', label: 'Conclusa' },
  { value: 'annullata', label: 'Annullata' },
  { value: 'deserta', label: 'Deserta' },
];

interface AssembliesFiltersProps {
  search: string;
  onSearch: (v: string) => void;
  status: string;
  onStatus: (v: string) => void;
  buildingId: string;
  onBuildingId: (v: string) => void;
  buildings: { id: string; name: string }[];
}

function AssembliesFilters(p: AssembliesFiltersProps): ReactElement {
  return (
    <FiltersBar
      search={<SearchBar value={p.search} onChange={p.onSearch} placeholder="Cerca assemblea..." />}
      filters={
        <>
          <ComboSelect
            value={p.status}
            onChange={p.onStatus}
            options={STATUS_OPTIONS}
            placeholder="Tutti gli stati"
            className="shrink-0 w-[170px]"
          />
          <ComboSelect
            value={p.buildingId}
            onChange={p.onBuildingId}
            options={[
              { value: 'all', label: 'Tutti gli immobili' },
              ...p.buildings.map((b) => ({ value: b.id, label: b.name })),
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

export default function AssembliesPage(): ReactElement {
  const buildings = useBuildingOptions();
  const router = useRouter();
  const {
    data: assemblies,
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
  } = usePaginatedQuery<AssemblyResponseDto, AssemblyFilters>({
    endpoint: '/assemblies',
    initialFilters: { buildingId: 'all', status: 'all' },
    errorMessage: 'Errore nel caricamento delle assemblee',
  });

  return (
    <PlanGate feature="le assemblee" module="moduleAssemblies">
      <div>
        <PageHeader
          title="Assemblee"
          description={`${String(total)} assemblee totali`}
          actions={
            <Link href="/studio/assemblee/nuova">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nuova Assemblea
              </Button>
            </Link>
          }
        />
        <AssembliesFilters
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
        {assemblies.length === 0 ? (
          <EmptyState icon={Gavel} title="Nessuna assemblea trovata" />
        ) : (
          <>
            <AssembliesTable
              items={assemblies}
              onRowClick={(id) => {
                router.push(`/studio/assemblee/${id}`);
              }}
            />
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
    </PlanGate>
  );
}
