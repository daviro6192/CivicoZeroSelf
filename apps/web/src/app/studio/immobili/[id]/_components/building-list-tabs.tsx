'use client';

import { type ReactElement, type ReactNode } from 'react';
import { Users, AlertTriangle, Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { EmptyState } from '@/components/shared/empty-state';
import { SearchBar } from '@/components/shared/search-bar';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { UNIT_TYPE_LABELS, labelFor } from '@/lib/enum-labels';
import type { CondominoItem, UnitItem, UnitsListResponse } from '../types';

export { DocTab } from './doc-tab';
export { TicketTab, ManutenzioniTab, AssembleeTab } from './building-activity-tabs';

interface DelinquencyMarker {
  condominoId: string;
}

interface BuildingFilter extends Record<string, string | undefined> {
  buildingId: string;
}

const OWNER_TITOLI = ['proprietario', 'comproprietario'];

function isOwner(titolo: string): boolean {
  return OWNER_TITOLI.includes(titolo);
}

// the millesimi of a unit belong to its main owner; co-owners hold nothing
function holdsUnit(u: { titolo: string; isMain?: boolean }): boolean {
  return isOwner(u.titolo) && u.isMain === true;
}

// a pure co-owner owns at least one unit but is never the main owner
function isPureCoOwner(c: CondominoItem): boolean {
  const ownerUnits = (c.units ?? []).filter((u) => isOwner(u.titolo));
  return ownerUnits.length > 0 && ownerUnits.every((u) => u.isMain !== true);
}

function sumMillesimi(c: CondominoItem): number {
  return (c.units ?? []).filter(holdsUnit).reduce((sum, u) => sum + u.millesimi, 0);
}

function CondominoStatus({ moroso }: { moroso: boolean }): ReactElement {
  if (moroso) {
    return <Badge variant="destructive">Moroso</Badge>;
  }
  return (
    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200" variant="outline">
      Regolare
    </Badge>
  );
}

function CondominoName({ c }: { c: CondominoItem }): ReactElement {
  if (isPureCoOwner(c)) {
    return (
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="pl-3">
          {c.firstName} {c.lastName}
        </span>
        <Badge variant="outline" className="text-[10px]">
          Comproprietario
        </Badge>
      </span>
    );
  }
  return (
    <span className="font-medium">
      {c.firstName} {c.lastName}
    </span>
  );
}

function buildCondominiColumns(bDel: DelinquencyMarker[]): DataListColumn<CondominoItem>[] {
  return [
    { header: 'Condomino', cell: (c) => <CondominoName c={c} /> },
    { header: 'Email', cell: (c) => <span className="text-muted-foreground">{c.email}</span> },
    {
      header: 'Millesimi',
      cell: (c) =>
        isPureCoOwner(c) ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <span className="font-mono">{sumMillesimi(c)}</span>
        ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'Stato',
      cell: (c) =>
        isPureCoOwner(c) ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <CondominoStatus moroso={bDel.some((x) => x.condominoId === c.id)} />
        ),
    },
  ];
}

function makeCondominoMobile(bDel: DelinquencyMarker[]) {
  return function renderCondomino(c: CondominoItem): ReactElement {
    const coOwner = isPureCoOwner(c);
    const moroso = bDel.some((x) => x.condominoId === c.id);
    return (
      <>
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className={`text-sm flex-1 min-w-0 ${coOwner ? 'text-muted-foreground pl-3' : 'font-semibold'}`}>
            {c.firstName} {c.lastName}
          </p>
          {coOwner ? (
            <Badge variant="outline" className="text-[10px]">
              Comproprietario
            </Badge>
          ) : (
            <CondominoStatus moroso={moroso} />
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate">{c.email}</p>
        {!coOwner && (
          <p className="text-xs text-muted-foreground mt-2">
            <span className="font-mono">{sumMillesimi(c)}</span> millesimi
          </p>
        )}
      </>
    );
  };
}

export function CondominiTab({
  buildingId,
  bDel,
  onNavigate,
  actions,
}: {
  buildingId: string;
  bDel: DelinquencyMarker[];
  onNavigate: (path: string) => void;
  actions?: ReactNode;
}): ReactElement {
  const q = usePaginatedQuery<CondominoItem, BuildingFilter>({
    endpoint: '/condomini',
    initialFilters: { buildingId },
    errorMessage: 'Errore nel caricamento dei condomini',
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SearchBar
          value={q.search}
          onChange={q.setSearch}
          placeholder="Cerca condomino..."
          className="flex-1 min-w-0"
        />
        {actions ? <div className="flex items-center gap-2 flex-shrink-0">{actions}</div> : null}
      </div>
      {q.data.length === 0 ? (
        <EmptyState icon={Users} title="Nessun condomino" />
      ) : (
        <>
          <DataList
            data={q.data}
            columns={buildCondominiColumns(bDel)}
            rowKey={(c) => c.id}
            onRowClick={(c) => {
              onNavigate(`/studio/immobili/${buildingId}/condomini/${c.id}`);
            }}
            renderMobile={makeCondominoMobile(bDel)}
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

function UnitCondominiCell({ u }: { u: UnitItem }): ReactElement {
  const owners = u.condomini ?? [];
  if (owners.length === 0) {
    return <span className="text-muted-foreground">{u.condominoName ?? '-'}</span>;
  }
  const main = owners.find((c) => isOwner(c.titolo) && c.isMain === true) ?? owners[0];
  const others = owners.filter((c) => c.id !== main?.id);
  return (
    <div className="flex flex-col gap-0.5 break-words">
      <span className="font-medium">{main?.condominoName}</span>
      {others.map((c) => (
        <span key={c.id} className="text-xs text-muted-foreground pl-3">
          ↳ {c.condominoName} ({c.titolo})
        </span>
      ))}
    </div>
  );
}

const UNIT_COLUMNS: DataListColumn<UnitItem>[] = [
  { header: 'Piano', cell: (u) => u.floor },
  { header: 'Int.', cell: (u) => <span className="font-mono">{u.number}</span> },
  { header: 'Tipo', cell: (u) => <Badge variant="secondary">{labelFor(UNIT_TYPE_LABELS, u.type)}</Badge> },
  { header: 'Mq', cell: (u) => `${String(u.sqm)} mq` },
  {
    header: 'Condomini',
    cell: (u) => <UnitCondominiCell u={u} />,
  },
  {
    header: 'Millesimi',
    cell: (u) => <span className="font-mono">{u.millesimi}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

function renderUnitMobile(u: UnitItem): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold">
          Piano {u.floor} <span className="font-mono text-muted-foreground">{u.number}</span>
        </p>
        <Badge variant="secondary">{labelFor(UNIT_TYPE_LABELS, u.type)}</Badge>
      </div>
      <div className="text-xs">
        <UnitCondominiCell u={u} />
      </div>
      <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
        <span>{u.sqm} mq</span>
        <span>
          <span className="font-mono">{u.millesimi}</span> millesimi
        </span>
      </div>
    </>
  );
}

export function UnitaTab({
  buildingId,
  unitsData,
  onNavigate,
  actions,
}: {
  buildingId: string;
  unitsData: UnitsListResponse | null;
  onNavigate: (path: string) => void;
  actions?: ReactNode;
}): ReactElement {
  const q = usePaginatedQuery<UnitItem, BuildingFilter>({
    endpoint: '/units',
    initialFilters: { buildingId },
    errorMessage: 'Errore nel caricamento delle unità',
  });
  const millesimalTotal = unitsData?.millesimalTotal ?? 0;
  const millesimalWarning = unitsData?.millesimalWarning ?? false;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SearchBar value={q.search} onChange={q.setSearch} placeholder="Cerca unita..." className="flex-1 min-w-0" />
        {actions ? <div className="flex items-center gap-2 flex-shrink-0">{actions}</div> : null}
      </div>
      {millesimalWarning && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>
            Totale millesimi: <strong className="font-mono">{millesimalTotal}</strong>/1000
          </span>
        </div>
      )}
      {q.data.length === 0 ? (
        <EmptyState icon={Layers} title="Nessuna unità" description="Aggiungi la prima unità a questo immobile." />
      ) : (
        <>
          <DataList
            data={q.data}
            columns={UNIT_COLUMNS}
            rowKey={(u) => u.id}
            onRowClick={(u) => {
              onNavigate(`/studio/immobili/${buildingId}/unita/${u.id}`);
            }}
            renderMobile={renderUnitMobile}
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
