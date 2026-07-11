import { type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { StatusBadge } from '@/components/shared/status-badge';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

const priorityVariants: Record<string, 'destructive' | 'outline' | 'secondary'> = {
  alta: 'destructive',
  media: 'outline',
  bassa: 'secondary',
};

interface MaintenanceItem {
  id: string;
  title: string;
  buildingName: string;
  supplierName?: string | null;
  status: string;
  priority: string;
  kind?: string;
  scheduledDate?: string | null;
  cost?: number | null;
}

interface MaintenanceTableProps {
  items: MaintenanceItem[];
  basePath?: string;
}

function buildColumns(hidePriority: boolean): DataListColumn<MaintenanceItem>[] {
  const cols: DataListColumn<MaintenanceItem>[] = [
    { header: 'Titolo', cell: (m) => <span className="font-medium">{m.title}</span> },
    { header: 'Immobile', cell: (m) => m.buildingName },
    { header: 'Fornitore', cell: (m) => m.supplierName ?? '-' },
    { header: 'Stato', cell: (m) => <StatusBadge status={m.status} /> },
  ];
  if (!hidePriority) {
    cols.push({
      header: 'Priorità',
      cell: (m) => <Badge variant={priorityVariants[m.priority] ?? 'secondary'}>{m.priority}</Badge>,
    });
  }
  cols.push(
    { header: 'Data', cell: (m) => (m.scheduledDate ? new Date(m.scheduledDate).toLocaleDateString('it-IT') : '-') },
    {
      header: 'Costo',
      cell: (m) => <span className="font-mono">{fmt(m.cost ?? 0)}</span>,
      className: 'text-right',
      headerClassName: 'text-right',
    },
  );
  return cols;
}

function makeRenderMobile(hidePriority: boolean): (m: MaintenanceItem) => ReactElement {
  return function renderMobile(m: MaintenanceItem): ReactElement {
    return (
      <>
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className="text-sm font-semibold flex-1 min-w-0">{m.title}</p>
          <StatusBadge status={m.status} />
        </div>
        <p className="text-xs text-muted-foreground truncate">
          {m.buildingName}
          {m.supplierName ? ` · ${m.supplierName}` : ''}
        </p>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          {!hidePriority && <Badge variant={priorityVariants[m.priority] ?? 'secondary'}>{m.priority}</Badge>}
          {m.scheduledDate && (
            <span className="text-xs text-muted-foreground">
              {new Date(m.scheduledDate).toLocaleDateString('it-IT')}
            </span>
          )}
          {m.cost && m.cost > 0 && <span className="text-xs font-mono">{fmt(m.cost)}</span>}
        </div>
      </>
    );
  };
}

export function MaintenanceTable({ items, basePath = '/studio/interventi' }: MaintenanceTableProps): ReactElement {
  const router = useRouter();
  const hidePriority = basePath === '/studio/forniture';
  return (
    <DataList
      data={items}
      columns={buildColumns(hidePriority)}
      rowKey={(m) => m.id}
      onRowClick={(m) => {
        router.push(`${basePath}/${m.id}`);
      }}
      renderMobile={makeRenderMobile(hidePriority)}
    />
  );
}
