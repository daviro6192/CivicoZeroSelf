'use client';

import { type ReactElement } from 'react';
import { Mail, Loader2, RotateCcw, Clock, CheckCircle2, XCircle, Skull, Cog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/shared/empty-state';
import { DataList, type DataListColumn } from '@/components/shared/data-list';

export interface EmailQueueItem {
  id: string;
  recipientEmail: string;
  templateSlug: string;
  status: 'queued' | 'processing' | 'sent' | 'failed' | 'dead';
  attempts: number;
  createdAt: string;
  sentAt: string | null;
}

export interface QueueStats {
  queued: number;
  processing: number;
  sent: number;
  failed: number;
  dead: number;
}

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
};

const STATUS_LABELS: Record<EmailQueueItem['status'], string> = {
  queued: 'In coda',
  processing: 'In elaborazione',
  sent: 'Inviata',
  failed: 'Fallita',
  dead: 'Morta',
};

const STATUS_COLORS: Record<EmailQueueItem['status'], string> = {
  queued: 'bg-gray-100 text-gray-700',
  processing: 'bg-blue-100 text-blue-700',
  sent: 'bg-emerald-100 text-emerald-700',
  failed: 'bg-red-100 text-red-700',
  dead: 'bg-purple-100 text-purple-700',
};

function StatusBadge({ status }: { status: EmailQueueItem['status'] }): ReactElement {
  return <Badge className={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Badge>;
}

function RetryButton({
  item,
  retryingId,
  onRetry,
}: {
  item: EmailQueueItem;
  retryingId: string | null;
  onRetry: (id: string) => void;
}): ReactElement | null {
  if (item.status !== 'failed' && item.status !== 'dead') {
    return null;
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={retryingId === item.id}
      onClick={(e) => {
        e.stopPropagation();
        onRetry(item.id);
      }}
    >
      {retryingId === item.id ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <RotateCcw className="h-3.5 w-3.5" />
      )}
    </Button>
  );
}

export function StatsCards({ stats, loading }: { stats: QueueStats | null; loading: boolean }): ReactElement {
  if (loading || !stats) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-4 pb-4">
              <div className="h-12 flex items-center justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }
  const items = [
    { icon: Clock, label: 'In coda', value: stats.queued, color: 'text-gray-600' },
    { icon: Cog, label: 'In elaborazione', value: stats.processing, color: 'text-blue-600' },
    { icon: CheckCircle2, label: 'Inviate', value: stats.sent, color: 'text-green-600' },
    { icon: XCircle, label: 'Fallite', value: stats.failed, color: 'text-red-600' },
    { icon: Skull, label: 'Morte', value: stats.dead, color: 'text-purple-600' },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
              <item.icon className={`h-5 w-5 shrink-0 ${item.color}`} />
              <div className="min-w-0 w-full">
                <p className="text-xs font-medium text-muted-foreground break-words">{item.label}</p>
                <p className="text-xl font-bold">{item.value}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function buildColumns(retryingId: string | null, onRetry: (id: string) => void): DataListColumn<EmailQueueItem>[] {
  return [
    { header: 'Destinatario', cell: (i) => <span className="font-medium">{i.recipientEmail}</span> },
    { header: 'Template', cell: (i) => <span className="text-muted-foreground">{i.templateSlug}</span> },
    { header: 'Stato', cell: (i) => <StatusBadge status={i.status} /> },
    { header: 'Tentativi', cell: (i) => <span className="text-muted-foreground">{i.attempts}</span> },
    {
      header: 'Creata',
      cell: (i) => (
        <span className="text-muted-foreground">{new Date(i.createdAt).toLocaleString('it-IT', DATE_FORMAT)}</span>
      ),
    },
    {
      header: 'Inviata',
      cell: (i) => (
        <span className="text-muted-foreground">
          {i.sentAt ? new Date(i.sentAt).toLocaleString('it-IT', DATE_FORMAT) : '—'}
        </span>
      ),
    },
    {
      header: '',
      headerClassName: 'w-20',
      cell: (i) => <RetryButton item={i} retryingId={retryingId} onRetry={onRetry} />,
    },
  ];
}

function renderQueueMobile(
  item: EmailQueueItem,
  retryingId: string | null,
  onRetry: (id: string) => void,
): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold flex-1 min-w-0 truncate">{item.recipientEmail}</p>
        <StatusBadge status={item.status} />
      </div>
      <p className="text-xs text-muted-foreground truncate">{item.templateSlug}</p>
      <div className="flex items-center justify-between gap-2 mt-3">
        <div className="text-xs text-muted-foreground">
          <span>Tent: {item.attempts}</span>
          <span className="mx-2">&middot;</span>
          <span>{new Date(item.createdAt).toLocaleString('it-IT', DATE_FORMAT)}</span>
        </div>
        <RetryButton item={item} retryingId={retryingId} onRetry={onRetry} />
      </div>
    </>
  );
}

export function QueueTable({
  loading,
  items,
  retryingId,
  onRetry,
}: {
  loading: boolean;
  items: EmailQueueItem[];
  retryingId: string | null;
  onRetry: (id: string) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (items.length === 0) {
    return <EmptyState icon={Mail} title="Nessuna email in coda" description="La coda email e vuota." />;
  }
  return (
    <DataList
      data={items}
      columns={buildColumns(retryingId, onRetry)}
      rowKey={(i) => i.id}
      renderMobile={(i) => renderQueueMobile(i, retryingId, onRetry)}
    />
  );
}
