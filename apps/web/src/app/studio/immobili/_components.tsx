import { type ReactElement } from 'react';
import { Building2, Bell, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataList, type DataListColumn } from '@/components/shared/data-list';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

interface Building {
  id: string;
  name: string;
  address: string;
  city: string;
  unitsCount: number;
  actualUnitsCount?: number;
  balance: number;
  delinquencyTotal: number;
  notificationCount?: number;
  isActive?: boolean;
}

interface BuildingsTableProps {
  filtered: Building[];
  onRowClick: (id: string) => void;
  archived?: boolean;
  onRestore?: (id: string) => void;
}

function RestoreButton({ id, onRestore }: { id: string; onRestore: (id: string) => void }): ReactElement {
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={(e) => {
        e.stopPropagation();
        onRestore(id);
      }}
    >
      <RotateCcw className="h-3.5 w-3.5 mr-2" />
      Ripristina
    </Button>
  );
}

function NameCell({ name }: { name: string }): ReactElement {
  return (
    <div className="flex items-center gap-2">
      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Building2 className="h-4 w-4 text-primary" />
      </div>
      <span className="font-medium">{name}</span>
    </div>
  );
}

function DelinquencyBadge({ total }: { total: number }): ReactElement {
  if (total > 0) {
    return <Badge variant="destructive">{fmt(total)}</Badge>;
  }
  return (
    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200" variant="outline">
      OK
    </Badge>
  );
}

function NotificationBadge({ count }: { count: number }): ReactElement {
  if (count <= 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  return (
    <Badge variant="destructive" className="gap-1">
      <Bell className="h-3 w-3" />
      {count}
    </Badge>
  );
}

const COLUMNS: DataListColumn<Building>[] = [
  { header: 'Nome', cell: (b) => <NameCell name={b.name} /> },
  { header: 'Indirizzo', cell: (b) => <span className="text-muted-foreground">{b.address}</span> },
  { header: 'Città', cell: (b) => <span className="text-muted-foreground">{b.city}</span> },
  {
    header: 'Unità',
    cell: (b) => <span className="font-mono">{b.actualUnitsCount ?? b.unitsCount}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  { header: 'Notifiche', cell: (b) => <NotificationBadge count={b.notificationCount ?? 0} /> },
  { header: 'Morosità', cell: (b) => <DelinquencyBadge total={b.delinquencyTotal} /> },
];

function archivedColumns(onRestore: (id: string) => void): DataListColumn<Building>[] {
  return [
    { header: 'Nome', cell: (b) => <NameCell name={b.name} /> },
    { header: 'Indirizzo', cell: (b) => <span className="text-muted-foreground">{b.address}</span> },
    { header: 'Città', cell: (b) => <span className="text-muted-foreground">{b.city}</span> },
    {
      header: 'Unità',
      cell: (b) => <span className="font-mono">{b.actualUnitsCount ?? b.unitsCount}</span>,
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'Azioni',
      cell: (b) => <RestoreButton id={b.id} onRestore={onRestore} />,
      className: 'text-right',
      headerClassName: 'text-right',
    },
  ];
}

function makeRenderMobile(archived: boolean, onRestore?: (id: string) => void) {
  return function renderMobile(b: Building): ReactElement {
    return (
      <>
        <div className="flex items-start justify-between gap-2 mb-2">
          <NameCell name={b.name} />
          {!archived && <DelinquencyBadge total={b.delinquencyTotal} />}
        </div>
        <p className="text-xs text-muted-foreground truncate">
          {b.address} &middot; {b.city}
        </p>
        <div className="flex items-center justify-between gap-3 mt-3 text-xs">
          <span className="text-muted-foreground">
            Unità: <span className="font-mono text-foreground">{b.actualUnitsCount ?? b.unitsCount}</span>
          </span>
          {archived && onRestore ? (
            <RestoreButton id={b.id} onRestore={onRestore} />
          ) : (
            <NotificationBadge count={b.notificationCount ?? 0} />
          )}
        </div>
      </>
    );
  };
}

export function BuildingsTable({
  filtered,
  onRowClick,
  archived = false,
  onRestore,
}: BuildingsTableProps): ReactElement {
  return (
    <DataList
      data={filtered}
      columns={archived && onRestore ? archivedColumns(onRestore) : COLUMNS}
      rowKey={(b) => b.id}
      onRowClick={
        archived
          ? undefined
          : (b): void => {
              onRowClick(b.id);
            }
      }
      renderMobile={makeRenderMobile(archived, onRestore)}
    />
  );
}
