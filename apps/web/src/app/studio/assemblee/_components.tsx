import { type ReactElement } from 'react';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { StatusBadge } from '@/components/shared/status-badge';
import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';

function formatDate(date: string, time: string, endTime?: string): string {
  if (!date) {
    return '-';
  }
  const interval = endTime ? `${time} - ${endTime}` : time;
  return `${new Date(date).toLocaleDateString('it-IT')} ${interval}`;
}

function typeBadge(type: string): ReactElement {
  const label = type === 'straordinaria' ? 'Straordinaria' : 'Ordinaria';
  const variant = type === 'straordinaria' ? 'outline' : 'secondary';
  return <Badge variant={variant}>{label}</Badge>;
}

const COLUMNS: DataListColumn<AssemblyResponseDto>[] = [
  { header: 'Titolo', cell: (a) => <span className="font-medium">{a.title}</span> },
  { header: 'Immobile', cell: (a) => <span className="text-muted-foreground">{a.buildingName}</span> },
  { header: 'Tipo', cell: (a) => typeBadge(a.type) },
  { header: 'Data', cell: (a) => formatDate(a.date, a.time, a.endTime) },
  {
    header: 'Partecipanti',
    cell: (a) => <span className="font-mono">{a.participantsCount ?? a.participants?.length ?? 0}</span>,
  },
  { header: 'Stato', cell: (a) => <StatusBadge status={a.status} /> },
];

function renderMobile(a: AssemblyResponseDto): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold flex-1 min-w-0">{a.title}</p>
        <StatusBadge status={a.status} />
      </div>
      <p className="text-xs text-muted-foreground truncate">{a.buildingName}</p>
      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
        <span>{formatDate(a.date, a.time, a.endTime)}</span>
        <span>&middot;</span>
        <span>{a.participantsCount ?? a.participants?.length ?? 0} partecipanti</span>
      </div>
      <div className="mt-3">{typeBadge(a.type)}</div>
    </>
  );
}

interface AssembliesTableProps {
  items: AssemblyResponseDto[];
  onRowClick: (id: string) => void;
}

export function AssembliesTable({ items, onRowClick }: AssembliesTableProps): ReactElement {
  return (
    <DataList
      data={items}
      columns={COLUMNS}
      rowKey={(a) => a.id}
      onRowClick={(a) => {
        onRowClick(a.id);
      }}
      renderMobile={renderMobile}
    />
  );
}
