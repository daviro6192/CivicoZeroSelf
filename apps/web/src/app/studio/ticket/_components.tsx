import { type ReactElement } from 'react';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { StatusBadge } from '@/components/shared/status-badge';

const priorityVariant: Record<string, 'destructive' | 'outline' | 'secondary'> = {
  alta: 'destructive',
  media: 'outline',
  bassa: 'secondary',
};

interface Ticket {
  id: string;
  title: string;
  condominoName: string;
  buildingName: string;
  category: string;
  priority: string;
  status: string;
}

interface TicketsTableProps {
  filtered: Ticket[];
  onRowClick: (id: string) => void;
}

const COLUMNS: DataListColumn<Ticket>[] = [
  { header: 'Titolo', cell: (t) => <span className="font-medium">{t.title}</span> },
  { header: 'Condomino', cell: (t) => t.condominoName },
  { header: 'Immobile', cell: (t) => <span className="text-muted-foreground">{t.buildingName}</span> },
  { header: 'Categoria', cell: (t) => <Badge variant="secondary">{t.category}</Badge> },
  {
    header: 'Priorità',
    cell: (t) => <Badge variant={priorityVariant[t.priority] ?? 'secondary'}>{t.priority}</Badge>,
  },
  { header: 'Stato', cell: (t) => <StatusBadge status={t.status} /> },
];

function renderMobile(t: Ticket): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold flex-1 min-w-0">{t.title}</p>
        <StatusBadge status={t.status} />
      </div>
      <p className="text-xs text-muted-foreground truncate">
        {t.condominoName} &middot; {t.buildingName}
      </p>
      <div className="flex items-center gap-2 mt-3">
        <Badge variant={priorityVariant[t.priority] ?? 'secondary'}>{t.priority}</Badge>
        <Badge variant="secondary">{t.category}</Badge>
      </div>
    </>
  );
}

export function TicketsTable({ filtered, onRowClick }: TicketsTableProps): ReactElement {
  return (
    <DataList
      data={filtered}
      columns={COLUMNS}
      rowKey={(t) => t.id}
      onRowClick={(t) => {
        onRowClick(t.id);
      }}
      renderMobile={renderMobile}
    />
  );
}
