'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Wrench, MessageSquare, Calendar, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { SearchBar } from '@/components/shared/search-bar';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { TicketResponseDto } from '@civicozero/shared/dto/tickets';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';
import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
const fmtDate = (d: string): string => new Date(d).toLocaleDateString('it-IT');

interface SectionProps {
  buildingId: string;
  onNavigate: (path: string) => void;
}

interface BuildingFilter extends Record<string, string | undefined> {
  buildingId: string;
}

const TICKET_COLUMNS: DataListColumn<TicketResponseDto>[] = [
  { header: 'Titolo', cell: (t) => <span className="font-medium">{t.title}</span> },
  { header: 'Condomino', cell: (t) => t.condominoName },
  { header: 'Stato', cell: (t) => <StatusBadge status={t.status} /> },
];

function renderTicketMobile(t: TicketResponseDto): ReactElement {
  return (
    <>
      <StatusBadge status={t.status} className="mb-1.5" />
      <p className="text-sm font-semibold break-words">{t.title}</p>
      <p className="text-xs text-muted-foreground truncate mt-0.5">{t.condominoName}</p>
    </>
  );
}

export function TicketTab({ buildingId, onNavigate }: SectionProps): ReactElement {
  const q = usePaginatedQuery<TicketResponseDto, BuildingFilter>({
    endpoint: '/tickets',
    initialFilters: { buildingId },
    errorMessage: 'Errore nel caricamento dei ticket',
  });

  return (
    <div className="space-y-4">
      <SearchBar value={q.search} onChange={q.setSearch} placeholder="Cerca ticket..." />
      {q.data.length === 0 ? (
        <EmptyState icon={MessageSquare} title="Nessun ticket" />
      ) : (
        <>
          <DataList
            data={q.data}
            columns={TICKET_COLUMNS}
            rowKey={(t) => t.id}
            onRowClick={(t) => {
              onNavigate(`/studio/ticket/${t.id}?fromBuilding=${buildingId}`);
            }}
            renderMobile={renderTicketMobile}
          />
          <PaginationControls
            page={q.page}
            totalPages={q.totalPages}
            total={q.total}
            limit={q.limit}
            hasNext={q.hasNext}
            hasPrev={q.hasPrev}
            onPageChange={q.setPage}
          />
        </>
      )}
    </div>
  );
}

const MAINTENANCE_COLUMNS: DataListColumn<MaintenanceResponseDto>[] = [
  { header: 'Titolo', cell: (m) => <span className="font-medium">{m.title}</span> },
  { header: 'Fornitore', cell: (m) => m.supplierName ?? '-' },
  { header: 'Stato', cell: (m) => <StatusBadge status={m.status} /> },
  {
    header: 'Costo',
    cell: (m) => <span className="font-mono">{fmt(m.cost ?? 0)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

function renderMaintenanceMobile(m: MaintenanceResponseDto): ReactElement {
  return (
    <>
      <StatusBadge status={m.status} className="mb-1.5" />
      <p className="text-sm font-semibold break-words">{m.title}</p>
      <p className="text-xs text-muted-foreground truncate mt-0.5">{m.supplierName ?? 'Nessun fornitore'}</p>
      {m.cost && m.cost > 0 && <p className="text-xs font-mono mt-2">{fmt(m.cost)}</p>}
    </>
  );
}

export function ManutenzioniTab({ buildingId, onNavigate }: SectionProps): ReactElement {
  const q = usePaginatedQuery<MaintenanceResponseDto, BuildingFilter>({
    endpoint: '/maintenances',
    initialFilters: { buildingId },
    errorMessage: 'Errore nel caricamento degli interventi',
  });

  return (
    <div className="space-y-4">
      <SearchBar value={q.search} onChange={q.setSearch} placeholder="Cerca intervento..." />
      {q.data.length === 0 ? (
        <EmptyState icon={Wrench} title="Nessun intervento" />
      ) : (
        <>
          <DataList
            data={q.data}
            columns={MAINTENANCE_COLUMNS}
            rowKey={(m) => m.id}
            onRowClick={(m) => {
              onNavigate(`/studio/interventi/${m.id}?fromBuilding=${buildingId}`);
            }}
            renderMobile={renderMaintenanceMobile}
          />
          <PaginationControls
            page={q.page}
            totalPages={q.totalPages}
            total={q.total}
            limit={q.limit}
            hasNext={q.hasNext}
            hasPrev={q.hasPrev}
            onPageChange={q.setPage}
          />
        </>
      )}
    </div>
  );
}

const ASSEMBLY_COLUMNS: DataListColumn<AssemblyResponseDto>[] = [
  { header: 'Titolo', cell: (a) => <span className="font-medium">{a.title}</span> },
  { header: 'Tipo', cell: (a) => <Badge variant="secondary">{a.type}</Badge> },
  {
    header: 'Data',
    cell: (a) => (
      <>
        {a.date && fmtDate(a.date)} {a.time}
      </>
    ),
  },
  { header: 'Stato', cell: (a) => <StatusBadge status={a.status} /> },
];

function renderAssemblyMobile(a: AssemblyResponseDto): ReactElement {
  return (
    <>
      <StatusBadge status={a.status} className="mb-1.5" />
      <p className="text-sm font-semibold break-words">{a.title}</p>
      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1.5 flex-wrap">
        <Badge variant="secondary">{a.type}</Badge>
        {a.date && (
          <span>
            {fmtDate(a.date)} {a.time}
          </span>
        )}
      </div>
    </>
  );
}

export function AssembleeTab({ buildingId, onNavigate }: SectionProps): ReactElement {
  const q = usePaginatedQuery<AssemblyResponseDto, BuildingFilter>({
    endpoint: '/assemblies',
    initialFilters: { buildingId },
    errorMessage: 'Errore nel caricamento delle assemblee',
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar value={q.search} onChange={q.setSearch} placeholder="Cerca assemblea..." className="sm:flex-1" />
        <Link href={`/studio/assemblee/nuova?buildingId=${buildingId}`}>
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Nuova Assemblea
          </Button>
        </Link>
      </div>
      {q.data.length === 0 ? (
        <EmptyState icon={Calendar} title="Nessuna assemblea" />
      ) : (
        <>
          <DataList
            data={q.data}
            columns={ASSEMBLY_COLUMNS}
            rowKey={(a) => a.id}
            onRowClick={(a) => {
              onNavigate(`/studio/assemblee/${a.id}?fromBuilding=${buildingId}`);
            }}
            renderMobile={renderAssemblyMobile}
          />
          <PaginationControls
            page={q.page}
            totalPages={q.totalPages}
            total={q.total}
            limit={q.limit}
            hasNext={q.hasNext}
            hasPrev={q.hasPrev}
            onPageChange={q.setPage}
          />
        </>
      )}
    </div>
  );
}
