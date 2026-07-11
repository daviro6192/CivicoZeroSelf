'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Mail, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PlanGate } from '@/components/shared/plan-gate';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import type { CommunicationResponseDto } from '@civicozero/shared/dto/communications';
import { api } from '@/lib/api-client';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { CommunicationsTable } from './_components';

interface CommunicationFilters extends Record<string, string | undefined> {
  buildingId: string | undefined;
}

async function deleteCommunication(id: string, reload: () => Promise<void>): Promise<void> {
  try {
    await api(`/communications/${id}`, { method: 'DELETE' });
    toast.success('Bozza eliminata');
    await reload();
  } catch {}
}

export default function CommunicationsPage(): ReactElement {
  const buildings = useBuildingOptions();
  const q = usePaginatedQuery<CommunicationResponseDto, CommunicationFilters>({
    endpoint: '/communications',
    initialFilters: { buildingId: undefined },
    errorMessage: 'Errore nel caricamento delle comunicazioni',
  });
  const onDelete = (id: string): void => {
    void deleteCommunication(id, q.reload);
  };
  const {
    data,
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
  } = q;

  return (
    <PlanGate feature="le comunicazioni" module="moduleCommunications">
      <div>
        <PageHeader
          title="Comunicazioni"
          description={`${String(total)} comunicazioni`}
          actions={
            <Link href="/studio/comunicazioni/nuova">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nuova Comunicazione
              </Button>
            </Link>
          }
        />
        <FiltersBar
          search={<SearchBar value={search} onChange={setSearch} placeholder="Cerca per oggetto..." />}
          filters={
            <ComboSelect
              value={filters.buildingId ?? 'all'}
              onChange={(v) => {
                setFilter('buildingId', v === 'all' ? undefined : v);
              }}
              options={[
                { value: 'all', label: 'Tutti gli immobili' },
                ...buildings.map((b) => ({ value: b.id, label: b.name })),
              ]}
              searchable
              placeholder="Tutti gli immobili"
              className="shrink-0 w-[200px]"
            />
          }
        />
        {!loading && data.length === 0 ? (
          <EmptyState icon={Mail} title="Nessuna comunicazione" />
        ) : (
          <>
            <CommunicationsTable items={data} onDelete={onDelete} />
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
