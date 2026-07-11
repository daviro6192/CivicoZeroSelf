import { type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { Paperclip, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataList, type DataListColumn } from '@/components/shared/data-list';

interface CommunicationItem {
  id: string;
  subject: string;
  recipientCount: number;
  buildingName: string;
  status: string;
  sentDate?: string | null;
  attachmentIds?: string[] | null;
}

interface CommunicationsTableProps {
  items: CommunicationItem[];
  onDelete: (id: string) => void;
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Bozza',
  approved: 'Approvata',
  queued: 'In coda',
  sent: 'Inviata',
  cancelled: 'Annullata',
};

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-50 text-gray-700 border-gray-200',
  approved: 'bg-blue-50 text-blue-700 border-blue-200',
  queued: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  sent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

function StatusPill({ status }: { status: string }): ReactElement {
  return (
    <Badge className={STATUS_COLORS[status]} variant="outline">
      {STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

function AttachmentsCount({ ids }: { ids: string[] }): ReactElement {
  if (ids.length === 0) {
    return <>-</>;
  }
  return (
    <div className="inline-flex items-center gap-1">
      <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
      {ids.length}
    </div>
  );
}

function DeleteAction({
  item,
  onDelete,
}: {
  item: CommunicationItem;
  onDelete: (id: string) => void;
}): ReactElement | null {
  if (item.status !== 'draft') {
    return null;
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={(e) => {
        e.stopPropagation();
        if (window.confirm(`Eliminare la bozza "${item.subject}"?`)) {
          onDelete(item.id);
        }
      }}
      aria-label="Elimina bozza"
    >
      <Trash2 className="h-4 w-4 text-destructive" />
    </Button>
  );
}

function buildColumns(onDelete: (id: string) => void): DataListColumn<CommunicationItem>[] {
  return [
    { header: 'Oggetto', cell: (c) => <span className="font-medium">{c.subject}</span> },
    {
      header: 'Destinatari',
      cell: (c) => (
        <span className="text-sm">
          {c.recipientCount} {c.recipientCount === 1 ? 'destinatario' : 'destinatari'}
        </span>
      ),
    },
    { header: 'Immobile', cell: (c) => <span className="text-muted-foreground">{c.buildingName}</span> },
    {
      header: 'Data Invio',
      cell: (c) => (
        <span className="text-muted-foreground">
          {c.sentDate ? new Date(c.sentDate).toLocaleDateString('it-IT') : '-'}
        </span>
      ),
    },
    { header: 'Allegati', cell: (c) => <AttachmentsCount ids={c.attachmentIds ?? []} /> },
    { header: 'Stato', cell: (c) => <StatusPill status={c.status} /> },
    {
      header: '',
      headerClassName: 'w-12',
      cell: (c) => <DeleteAction item={c} onDelete={onDelete} />,
    },
  ];
}

function renderMobile(c: CommunicationItem, onDelete: (id: string) => void): ReactElement {
  const attCount = (c.attachmentIds ?? []).length;
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold flex-1 min-w-0">{c.subject}</p>
        <div className="flex items-center gap-2 shrink-0">
          <StatusPill status={c.status} />
          <DeleteAction item={c} onDelete={onDelete} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground truncate">
        {c.recipientCount} {c.recipientCount === 1 ? 'destinatario' : 'destinatari'} &middot; {c.buildingName}
      </p>
      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
        <span>{c.sentDate ? new Date(c.sentDate).toLocaleDateString('it-IT') : 'Non inviata'}</span>
        {attCount > 0 && (
          <span className="inline-flex items-center gap-1">
            <Paperclip className="h-3 w-3" />
            {attCount}
          </span>
        )}
      </div>
    </>
  );
}

export function CommunicationsTable({ items, onDelete }: CommunicationsTableProps): ReactElement {
  const router = useRouter();
  return (
    <DataList
      data={items}
      columns={buildColumns(onDelete)}
      rowKey={(c) => c.id}
      onRowClick={(c) => {
        router.push(`/studio/comunicazioni/${c.id}`);
      }}
      renderMobile={(c) => renderMobile(c, onDelete)}
    />
  );
}
