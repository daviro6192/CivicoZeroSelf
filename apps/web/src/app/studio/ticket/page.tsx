'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ticket, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PlanGate } from '@/components/shared/plan-gate';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import type { TicketResponseDto } from '@civicozero/shared/dto/tickets';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { TicketsTable } from './_components';

interface TicketFilters extends Record<string, string | undefined> {
  status: string;
  buildingId: string;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'Tutti gli stati' },
  { value: 'aperto', label: 'Aperto' },
  { value: 'in_lavorazione', label: 'In Lavorazione' },
  { value: 'risolto', label: 'Risolto' },
  { value: 'completato', label: 'Completato' },
];

function TicketFilters({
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
      search={<SearchBar value={search} onChange={onSearch} placeholder="Cerca ticket..." />}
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

export default function TicketsPage(): ReactElement {
  const buildings = useBuildingOptions();
  const router = useRouter();

  const {
    data: tickets,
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
  } = usePaginatedQuery<TicketResponseDto, TicketFilters>({
    endpoint: '/tickets',
    initialFilters: { status: 'all', buildingId: 'all' },
    errorMessage: 'Errore nel caricamento dei ticket',
  });

  return (
    <PlanGate feature="il ticketing avanzato" module="moduleTicketing">
      <div>
        <PageHeader
          title="Ticket"
          description={`${String(total)} ticket totali`}
          actions={
            <Link href="/studio/ticket/nuova">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nuovo ticket
              </Button>
            </Link>
          }
        />
        <TicketFilters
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
        {tickets.length === 0 ? (
          <EmptyState icon={Ticket} title="Nessun ticket trovato" />
        ) : (
          <>
            <TicketsTable
              filtered={tickets}
              onRowClick={(id) => {
                router.push(`/studio/ticket/${id}`);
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
