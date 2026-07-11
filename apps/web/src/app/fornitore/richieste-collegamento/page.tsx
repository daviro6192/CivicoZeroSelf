'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Mail, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/empty-state';
import { api, ApiClientError } from '@/lib/api-client';
import type { SupplierLinkRequestResponseDto } from '@civicozero/shared/dto/suppliers';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

const statusLabel: Record<string, string> = {
  pending: 'In attesa',
  accepted: 'Accettata',
  rejected: 'Rifiutata',
  expired: 'Scaduta',
};

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (status === 'accepted') {
    return 'default';
  }
  if (status === 'rejected' || status === 'expired') {
    return 'destructive';
  }
  return 'secondary';
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
}

function RequestDetails({ request }: { request: SupplierLinkRequestResponseDto }): ReactElement {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
      <div>
        <dt className="text-muted-foreground">Referente</dt>
        <dd className="font-medium">{request.contact}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Categoria</dt>
        <dd className="font-medium">{request.category}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Telefono</dt>
        <dd className="font-medium">{request.phone}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Partita IVA</dt>
        <dd className="font-medium font-mono">{request.piva}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Richiesta</dt>
        <dd className="font-medium">{formatDate(request.requestedAt)}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Scadenza</dt>
        <dd className="font-medium">{formatDate(request.expiresAt)}</dd>
      </div>
    </dl>
  );
}

function RequestActions({
  id,
  busy,
  onAccept,
  onReject,
}: {
  id: string;
  busy: boolean;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}): ReactElement {
  return (
    <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => {
          onReject(id);
        }}
        className="w-full sm:w-auto"
      >
        <XCircle className="h-4 w-4 mr-2" />
        Rifiuta
      </Button>
      <Button
        type="button"
        disabled={busy}
        onClick={() => {
          onAccept(id);
        }}
        className="w-full sm:w-auto"
      >
        {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
        Accetta
      </Button>
    </div>
  );
}

function RequestCard({
  request,
  busyId,
  onAccept,
  onReject,
}: {
  request: SupplierLinkRequestResponseDto;
  busyId: string | null;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}): ReactElement {
  const isPending = request.status === 'pending';
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="text-lg truncate">{request.fromStudioName}</CardTitle>
            <CardDescription>{request.company}</CardDescription>
          </div>
          <Badge variant={statusVariant(request.status)}>{statusLabel[request.status] ?? request.status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <RequestDetails request={request} />
        {isPending && (
          <RequestActions id={request.id} busy={busyId === request.id} onAccept={onAccept} onReject={onReject} />
        )}
      </CardContent>
    </Card>
  );
}

interface RunActionArgs {
  id: string;
  endpoint: string;
  successMsg: string;
  errorMsg: string;
  reload: () => Promise<void>;
  setBusyId: (v: string | null) => void;
}

async function runAction(args: RunActionArgs): Promise<void> {
  args.setBusyId(args.id);
  try {
    await api(args.endpoint, { method: 'POST' });
    toast.success(args.successMsg);
    await args.reload();
  } catch (err) {
    if (err instanceof ApiClientError) {
      toast.error(err.message);
    } else {
      toast.error(args.errorMsg);
    }
  } finally {
    args.setBusyId(null);
  }
}

function useLinkRequests(): {
  items: SupplierLinkRequestResponseDto[];
  loading: boolean;
  busyId: string | null;
  load: () => Promise<void>;
  handleAccept: (id: string) => Promise<void>;
  handleReject: (id: string) => Promise<void>;
} {
  const [items, setItems] = useState<SupplierLinkRequestResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<PaginatedResponse<SupplierLinkRequestResponseDto>>('/supplier-link-requests?limit=100', {
        silent: true,
      });
      setItems(res.data);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAccept = useCallback(
    (id: string) =>
      runAction({
        id,
        endpoint: `/supplier-link-requests/${id}/accept`,
        successMsg: 'Collegamento accettato',
        errorMsg: 'Errore durante accettazione',
        reload: load,
        setBusyId,
      }),
    [load],
  );

  const handleReject = useCallback(
    (id: string) =>
      runAction({
        id,
        endpoint: `/supplier-link-requests/${id}/reject`,
        successMsg: 'Richiesta rifiutata',
        errorMsg: 'Errore durante rifiuto',
        reload: load,
        setBusyId,
      }),
    [load],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return { items, loading, busyId, load, handleAccept, handleReject };
}

export default function LinkRequestsPage(): ReactElement {
  const { items, loading, busyId, handleAccept, handleReject } = useLinkRequests();

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Mail}
        title="Nessuna richiesta"
        description="Non hai richieste di collegamento da studi amministratori."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Richieste di collegamento</h1>
        <p className="text-base text-gray-500 mt-1">
          Studi amministratori che hanno chiesto di collegarti come fornitore
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {items.map((req) => (
          <RequestCard
            key={req.id}
            request={req}
            busyId={busyId}
            onAccept={(id) => {
              void handleAccept(id);
            }}
            onReject={(id) => {
              void handleReject(id);
            }}
          />
        ))}
      </div>
    </div>
  );
}
