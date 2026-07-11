import { type ReactElement } from 'react';
import { Printer, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';

interface Condomino {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  millesimi: number;
  buildingId: string;
  buildingName?: string;
  isDelinquent?: boolean;
  sharingMethod?: 'email' | 'cartaceo';
  hasUnit?: boolean;
  units?: { unitNumber: string }[];
}

// codici unita ordinati in modo naturale (T1, T2, T10 e non T1, T10, T2)
function formatUnits(units: { unitNumber: string }[] | undefined): string {
  if (!units || units.length === 0) {
    return '-';
  }
  return units
    .map((u) => u.unitNumber)
    .sort((a, b) => a.localeCompare(b, 'it', { numeric: true }))
    .join(', ');
}

function PaperBadge({ method }: { method?: 'email' | 'cartaceo' }): ReactElement | null {
  if (method !== 'cartaceo') {
    return null;
  }
  return (
    <span
      title="Riceve documenti anche in versione cartacea (la mail parte comunque)"
      className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5"
    >
      <Printer className="h-3 w-3" />
      Cartaceo
    </span>
  );
}

function NotAssignedBadge({ hasUnit }: { hasUnit?: boolean }): ReactElement | null {
  if (hasUnit !== false) {
    return null;
  }
  return (
    <span
      title="Condomino non assegnato a nessuna unità: non può accedere al portale"
      className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5"
    >
      <AlertCircle className="h-3 w-3" />
      Non assegnato
    </span>
  );
}

interface CondominiTableProps {
  filtered: Condomino[];
  onRowClick: (id: string) => void;
}

function StatusBadge({ delinquent }: { delinquent: boolean }): ReactElement {
  if (delinquent) {
    return <Badge variant="destructive">Moroso</Badge>;
  }
  return (
    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200" variant="outline">
      Regolare
    </Badge>
  );
}

function NameCell({ c }: { c: Condomino }): ReactElement {
  return (
    <div>
      <div className="flex items-center gap-2 flex-wrap">
        <p className="text-sm font-medium">
          {c.firstName} {c.lastName}
        </p>
        <PaperBadge method={c.sharingMethod} />
        <NotAssignedBadge hasUnit={c.hasUnit} />
      </div>
      <p className="text-xs text-muted-foreground">{c.email}</p>
    </div>
  );
}

const COLUMNS: DataListColumn<Condomino>[] = [
  { header: 'Condomino', cell: (c) => <NameCell c={c} /> },
  { header: 'Immobile', cell: (c) => <span className="text-muted-foreground">{c.buildingName ?? '-'}</span> },
  { header: 'Unità', cell: (c) => <span className="font-mono text-muted-foreground">{formatUnits(c.units)}</span> },
  {
    header: 'Millesimi',
    cell: (c) => <span className="font-mono">{c.millesimi}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  { header: 'Telefono', cell: (c) => <span className="text-muted-foreground">{c.phone}</span> },
  { header: 'Stato', cell: (c) => <StatusBadge delinquent={c.isDelinquent ?? false} /> },
];

function renderMobile(c: Condomino): ReactElement {
  const delinquent = c.isDelinquent ?? false;
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold truncate">
              {c.firstName} {c.lastName}
            </p>
            <PaperBadge method={c.sharingMethod} />
            <NotAssignedBadge hasUnit={c.hasUnit} />
          </div>
          <p className="text-xs text-muted-foreground truncate">{c.email}</p>
        </div>
        <StatusBadge delinquent={delinquent} />
      </div>
      <p className="text-xs text-muted-foreground truncate">
        {c.buildingName ?? '-'}
        {c.units && c.units.length > 0 && (
          <>
            {' '}
            &middot; <span className="font-mono">{formatUnits(c.units)}</span>
          </>
        )}
        {c.millesimi > 0 && (
          <>
            {' '}
            &middot; <span className="font-mono">{c.millesimi}</span> millesimi
          </>
        )}
      </p>
    </>
  );
}

export function CondominiTable({ filtered, onRowClick }: CondominiTableProps): ReactElement {
  return (
    <DataList
      data={filtered}
      columns={COLUMNS}
      rowKey={(c) => c.id}
      onRowClick={(c) => {
        onRowClick(c.id);
      }}
      renderMobile={renderMobile}
    />
  );
}
