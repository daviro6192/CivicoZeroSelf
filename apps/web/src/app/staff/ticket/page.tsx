'use client';

import { type ReactElement } from 'react';
import { Ticket } from 'lucide-react';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { Badge } from '@/components/ui/badge';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { TicketResponseDto } from '@civicozero/shared/dto/tickets';

interface StaffTicketFilters extends Record<string, string | undefined> {
  status: string;
  buildingId: string;
  priority: string;
}

const PRIORITY_VARIANT: Record<string, 'destructive' | 'warning' | 'default'> = {
  alta: 'destructive',
  media: 'warning',
  bassa: 'default',
};

function TicketFilters({
  search,
  onSearch,
  status,
  onStatus,
  building,
  onBuilding,
  priority,
  onPriority,
  buildings,
}: {
  search: string;
  onSearch: (v: string) => void;
  status: string;
  onStatus: (v: string) => void;
  building: string;
  onBuilding: (v: string) => void;
  priority: string;
  onPriority: (v: string) => void;
  buildings: { id: string; name: string }[];
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-3 mb-6">
      <SearchBar value={search} onChange={onSearch} placeholder="Cerca ticket..." className="w-64" />
      <ComboSelect
        value={status}
        onChange={onStatus}
        options={[
          { value: 'all', label: 'Tutti gli stati' },
          { value: 'aperto', label: 'Aperto' },
          { value: 'in_lavorazione', label: 'In Lavorazione' },
          { value: 'risolto', label: 'Risolto' },
          { value: 'completato', label: 'Completato' },
        ]}
        placeholder="Tutti gli stati"
        className="w-44"
      />
      <ComboSelect
        value={building}
        onChange={onBuilding}
        options={[
          { value: 'all', label: 'Tutti gli immobili' },
          ...buildings.map((b) => ({ value: b.id, label: b.name })),
        ]}
        searchable
        placeholder="Tutti gli immobili"
        className="w-52"
      />
      <ComboSelect
        value={priority}
        onChange={onPriority}
        options={[
          { value: 'all', label: 'Tutte le priorità' },
          { value: 'alta', label: 'Alta' },
          { value: 'media', label: 'Media' },
          { value: 'bassa', label: 'Bassa' },
        ]}
        placeholder="Tutte le priorità"
        className="w-44"
      />
    </div>
  );
}

const TICKET_COLUMNS: DataListColumn<TicketResponseDto>[] = [
  { header: 'ID', cell: (t) => <span className="font-mono">#{t.id.toUpperCase()}</span> },
  { header: 'Titolo', cell: (t) => <span className="font-medium text-gray-800">{t.title}</span> },
  { header: 'Condomino', cell: (t) => <span className="text-gray-700">{t.condominoName}</span> },
  { header: 'Immobile', cell: (t) => t.buildingName },
  { header: 'Categoria', cell: (t) => <Badge variant="primary">{t.category}</Badge> },
  {
    header: 'Priorità',
    cell: (t) => (
      <Badge variant={PRIORITY_VARIANT[t.priority] ?? 'default'}>
        {t.priority.charAt(0).toUpperCase() + t.priority.slice(1)}
      </Badge>
    ),
  },
  { header: 'Stato', cell: (t) => <StatusBadge status={t.status} /> },
  { header: 'Data', cell: (t) => new Date(t.createdAt).toLocaleDateString('it-IT') },
];

function TicketMobileCard({ t }: { t: TicketResponseDto }): ReactElement {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{t.title}</p>
          <p className="text-xs text-muted-foreground">
            <span className="font-mono">#{t.id.toUpperCase().slice(0, 8)}</span> - {t.condominoName}
          </p>
          <p className="text-xs text-muted-foreground truncate">{t.buildingName}</p>
        </div>
        <span className="text-xs text-muted-foreground shrink-0">
          {new Date(t.createdAt).toLocaleDateString('it-IT')}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="primary">{t.category}</Badge>
        <Badge variant={PRIORITY_VARIANT[t.priority] ?? 'default'}>
          {t.priority.charAt(0).toUpperCase() + t.priority.slice(1)}
        </Badge>
        <StatusBadge status={t.status} />
      </div>
    </div>
  );
}

function TicketTable({ items }: { items: TicketResponseDto[] }): ReactElement {
  if (items.length === 0) {
    return (
      <EmptyState icon={Ticket} title="Nessun ticket trovato" description="Prova a modificare i filtri di ricerca." />
    );
  }
  return (
    <DataList
      data={items}
      columns={TICKET_COLUMNS}
      renderMobile={(t) => <TicketMobileCard t={t} />}
      rowKey={(t) => t.id}
    />
  );
}

export default function StaffTicketsPage(): ReactElement {
  const buildings = useBuildingOptions();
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
  } = usePaginatedQuery<TicketResponseDto, StaffTicketFilters>({
    endpoint: '/tickets',
    initialFilters: { status: 'all', buildingId: 'all', priority: 'all' },
    errorMessage: 'Errore nel caricamento dei ticket',
  });

  return (
    <div>
      <PageHeader title="Ticket" description={`${String(total)} ticket totali`} />
      <TicketFilters
        search={search}
        onSearch={setSearch}
        status={filters.status}
        onStatus={(v) => {
          setFilter('status', v);
        }}
        building={filters.buildingId}
        onBuilding={(v) => {
          setFilter('buildingId', v);
        }}
        priority={filters.priority}
        onPriority={(v) => {
          setFilter('priority', v);
        }}
        buildings={buildings}
      />
      <TicketTable items={tickets} />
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
