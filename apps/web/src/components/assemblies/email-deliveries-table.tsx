'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { api } from '@/lib/api-client';

interface DeliveryDto {
  id: string;
  recipientEmail: string;
  templateSlug: string;
  status: string;
  attempts: number;
  sentAt: string | null;
  lastError: string | null;
  createdAt: string;
}

const TEMPLATE_LABEL: Record<string, string> = {
  assembly_convocation: 'Convocazione',
  assembly_reminder: 'Promemoria',
  assembly_update: 'Aggiornamento',
  assembly_minutes: 'Verbale',
  assembly_cancelled: 'Annullamento',
};

function templateLabel(slug: string): string {
  return TEMPLATE_LABEL[slug] ?? slug;
}

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  sent: 'default',
  queued: 'secondary',
  processing: 'secondary',
  failed: 'destructive',
  dead: 'destructive',
};

const STATUS_LABEL: Record<string, string> = {
  sent: 'Inviata',
  queued: 'In coda',
  processing: 'In elaborazione',
  failed: 'Fallita',
  dead: 'Non recapitata',
};

function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status;
}

function formatDate(iso: string | null): string {
  if (!iso) {
    return '-';
  }
  return new Date(iso).toLocaleString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function RetryButton({
  d,
  retrying,
  onRetry,
}: {
  d: DeliveryDto;
  retrying: boolean;
  onRetry: (id: string) => void;
}): ReactElement | null {
  const canRetry = d.status === 'failed' || d.status === 'dead';
  if (!canRetry) {
    return null;
  }
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={retrying}
      onClick={() => {
        onRetry(d.id);
      }}
    >
      <RefreshCw className="h-3 w-3 mr-1" />
      Re-invia
    </Button>
  );
}

function buildColumns(retryingId: string | null, onRetry: (id: string) => void): DataListColumn<DeliveryDto>[] {
  return [
    { header: 'Destinatario', cell: (d) => <span className="text-sm">{d.recipientEmail}</span> },
    { header: 'Tipo', cell: (d) => <span className="text-xs">{templateLabel(d.templateSlug)}</span> },
    {
      header: 'Stato',
      cell: (d) => <Badge variant={STATUS_VARIANT[d.status] ?? 'outline'}>{statusLabel(d.status)}</Badge>,
    },
    {
      header: 'Quando',
      cell: (d) => <span className="text-xs text-muted-foreground">{formatDate(d.sentAt ?? d.createdAt)}</span>,
    },
    {
      header: '',
      cell: (d) => <RetryButton d={d} retrying={retryingId === d.id} onRetry={onRetry} />,
    },
  ];
}

function MobileCard({
  d,
  retryingId,
  onRetry,
}: {
  d: DeliveryDto;
  retryingId: string | null;
  onRetry: (id: string) => void;
}): ReactElement {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium truncate">{d.recipientEmail}</p>
        <Badge variant={STATUS_VARIANT[d.status] ?? 'outline'}>{statusLabel(d.status)}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">{templateLabel(d.templateSlug)}</p>
      <p className="text-xs text-muted-foreground">{formatDate(d.sentAt ?? d.createdAt)}</p>
      {d.lastError && <p className="text-xs text-destructive break-all">{d.lastError}</p>}
      <div className="pt-1">
        <RetryButton d={d} retrying={retryingId === d.id} onRetry={onRetry} />
      </div>
    </div>
  );
}

export function EmailDeliveriesTable({ assemblyId }: { assemblyId: string }): ReactElement {
  const [items, setItems] = useState<DeliveryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await api<DeliveryDto[]>(`/assemblies/${assemblyId}/email-deliveries`));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [assemblyId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRetry = async (id: string): Promise<void> => {
    setRetryingId(id);
    try {
      await api(`/assemblies/${assemblyId}/email-deliveries/${id}/retry`, { method: 'POST' });
      toast.success('Invio rimesso in coda');
      await load();
    } catch {
      toast.error('Errore durante il re-invio');
    } finally {
      setRetryingId(null);
    }
  };

  const onRetry = (id: string): void => {
    void handleRetry(id);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Comunicazioni inviate</CardTitle>
      </CardHeader>
      <CardContent>
        {loading && <p className="text-sm text-muted-foreground py-4 text-center">Caricamento...</p>}
        {!loading && items.length === 0 && (
          <p className="text-sm text-muted-foreground py-4 text-center">Nessuna email inviata per questa assemblea</p>
        )}
        {!loading && items.length > 0 && (
          <DataList
            data={items}
            columns={buildColumns(retryingId, onRetry)}
            renderMobile={(d) => <MobileCard d={d} retryingId={retryingId} onRetry={onRetry} />}
            rowKey={(d) => d.id}
          />
        )}
      </CardContent>
    </Card>
  );
}
