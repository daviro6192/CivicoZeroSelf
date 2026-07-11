'use client';

import { type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import type { AgendaItemResponseDto } from '@civicozero/shared/dto/agenda';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { PriorityFilters, TypeFilters, AgendaItemCard } from './_components';

interface AgendaFilters extends Record<string, string | undefined> {
  priority: string;
  type: string;
}

const PRIORITIES = ['alta', 'media', 'bassa'];

const TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: 'rate', label: 'Finanze' },
  { value: 'ticket', label: 'Ticket' },
  { value: 'assembly', label: 'Assemblee' },
  { value: 'maintenance', label: 'Interventi' },
];

function buildItemLink(type: string, linkedId: string | undefined): string | null {
  if (!linkedId) {
    return null;
  }
  switch (type) {
    case 'ticket':
      return `/studio/ticket/${linkedId}`;
    case 'assembly':
      return `/studio/assemblee/${linkedId}`;
    case 'maintenance':
      return `/studio/interventi/${linkedId}`;
    case 'rate':
      return '/studio/finanze';
    default:
      return null;
  }
}

export default function AgendaPage(): ReactElement {
  const router = useRouter();
  const {
    data: items,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    filters,
    setFilter,
    setPage,
  } = usePaginatedQuery<AgendaItemResponseDto, AgendaFilters>({
    endpoint: '/agenda',
    initialFilters: { priority: 'all', type: 'all' },
    errorMessage: "Errore nel caricamento dell'agenda",
  });

  return (
    <div>
      <PageHeader title="Agenda" description={`${String(total)} attività in programma`} />
      <div className="mb-6 space-y-3">
        <PriorityFilters
          priorities={PRIORITIES}
          filterPriority={filters.priority === 'all' ? null : filters.priority}
          onToggle={(p) => {
            setFilter('priority', filters.priority === p ? 'all' : p);
          }}
        />
        <TypeFilters
          types={TYPE_OPTIONS}
          filterType={filters.type === 'all' ? null : filters.type}
          onToggle={(t) => {
            setFilter('type', filters.type === t ? 'all' : t);
          }}
        />
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Tutto in ordine!"
          description="Non ci sono attività con i filtri selezionati."
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item) => (
              <AgendaItemCard
                key={item.id}
                item={item}
                onClick={() => {
                  const href = buildItemLink(item.type, item.linkedId);
                  if (href) {
                    router.push(href);
                  }
                }}
              />
            ))}
          </div>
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
