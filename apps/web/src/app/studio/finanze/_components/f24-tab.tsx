'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Landmark, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/shared/empty-state';
import { api, apiDownload } from '@/lib/api-client';
import type { F24AlertsResponseDto, F24PendingResponseDto, F24ResponseDto } from '@civicozero/shared/dto/finance';
import { fmtEUR, fmtDate, PendingMonthBlock, F24Card, StudioAlertsCard } from './f24-views';

interface F24Data {
  pending: F24PendingResponseDto | null;
  models: F24ResponseDto[];
  alerts: F24AlertsResponseDto | null;
  loading: boolean;
  reload: () => Promise<void>;
}

function useF24(buildingId: string): F24Data {
  const [pending, setPending] = useState<F24PendingResponseDto | null>(null);
  const [models, setModels] = useState<F24ResponseDto[]>([]);
  const [alerts, setAlerts] = useState<F24AlertsResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!buildingId) {
      setPending(null);
      setModels([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [pendingRes, listRes, alertsRes] = await Promise.all([
        api<F24PendingResponseDto>(`/f24/pending?buildingId=${buildingId}`),
        api<{ data: F24ResponseDto[] }>(`/f24?buildingId=${buildingId}&limit=50`),
        api<F24AlertsResponseDto>('/f24/alerts', { silent: true }).catch(() => null),
      ]);
      setPending(pendingRes);
      setModels(listRes.data);
      setAlerts(alertsRes);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { pending, models, alerts, loading, reload };
}

function PendingCard({
  pending,
  buildingId,
  onGenerated,
}: {
  pending: F24PendingResponseDto;
  buildingId: string;
  onGenerated: () => void;
}): ReactElement {
  const [excluded, setExcluded] = useState(new Set<string>());
  const [generating, setGenerating] = useState(false);

  const toggle = (supplierId: string): void => {
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(supplierId)) {
        next.delete(supplierId);
      } else {
        next.add(supplierId);
      }
      return next;
    });
  };

  const generate = async (): Promise<void> => {
    setGenerating(true);
    try {
      await api('/f24/generate', {
        method: 'POST',
        body: JSON.stringify({ buildingId, excludeSupplierIds: [...excluded] }),
      });
      toast.success('F24 generato');
      setExcluded(new Set());
      onGenerated();
    } catch {
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" />
            Ritenute da versare
          </span>
          <Badge variant={pending.thresholdReached ? 'destructive' : 'secondary'}>
            {pending.thresholdReached
              ? `Soglia ${fmtEUR(pending.threshold)} superata`
              : `Sotto soglia ${fmtEUR(pending.threshold)}`}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {pending.months.map((month) => (
          <PendingMonthBlock
            key={`${String(month.year)}-${String(month.month)}`}
            month={month}
            excluded={excluded}
            onToggleSupplier={toggle}
          />
        ))}
        <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm">
            <span className="font-semibold tabular-nums">{fmtEUR(pending.totalPending)}</span>
            <span className="text-muted-foreground">
              {pending.nextDueDate && ` · versamento previsto entro il ${fmtDate(pending.nextDueDate)}`}
            </span>
          </div>
          <Button size="sm" disabled={generating} onClick={() => void generate()}>
            Genera F24
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function useF24Actions(reload: () => Promise<void>): {
  handleDelete: (f24: F24ResponseDto) => Promise<void>;
  handleMarkPaid: (f24: F24ResponseDto) => Promise<void>;
  handleDownloaded: (f24: F24ResponseDto) => Promise<void>;
} {
  const handleDelete = async (f24: F24ResponseDto): Promise<void> => {
    try {
      await api(`/f24/${f24.id}`, { method: 'DELETE' });
      toast.success('F24 eliminato, ritenute tornate in coda');
      await reload();
    } catch {}
  };

  const handleMarkPaid = async (f24: F24ResponseDto): Promise<void> => {
    if (!window.confirm(`Segnare come pagato l'F24 da ${fmtEUR(f24.totalAmount)}?`)) {
      return;
    }
    try {
      await api(`/f24/${f24.id}/mark-paid`, { method: 'POST', body: JSON.stringify({}) });
      toast.success('F24 segnato come pagato');
      await reload();
    } catch {}
  };

  const handleDownloaded = async (f24: F24ResponseDto): Promise<void> => {
    try {
      await api(`/f24/${f24.id}/mark-downloaded`, { method: 'POST', silent: true });
      await reload();
    } catch {}
  };

  return { handleDelete, handleMarkPaid, handleDownloaded };
}

export function F24Tab({ selectedBuilding }: { selectedBuilding: string }): ReactElement {
  const { pending, models, alerts, loading, reload } = useF24(selectedBuilding);
  const { handleDelete, handleMarkPaid, handleDownloaded } = useF24Actions(reload);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {alerts && <StudioAlertsCard alerts={alerts} />}
      {pending && pending.months.length > 0 && (
        <PendingCard pending={pending} buildingId={selectedBuilding} onGenerated={() => void reload()} />
      )}
      {models.map((f24) => (
        <F24Card
          key={f24.id}
          f24={f24}
          actions={{
            onDownloadPdf: (item) => {
              if (item.pdfDocumentId) {
                void apiDownload(`/documents/${item.pdfDocumentId}/download`, `f24-${item.dueDate}.pdf`).then(() =>
                  handleDownloaded(item),
                );
              }
            },
            onDownloadTracciato: (item) => {
              void apiDownload(`/f24/${item.id}/tracciato`, `f24-${item.dueDate}.f24`).then(() =>
                handleDownloaded(item),
              );
            },
            onMarkPaid: (item) => void handleMarkPaid(item),
            onDelete: (item) => void handleDelete(item),
          }}
        />
      ))}
      {models.length === 0 && (!pending || pending.months.length === 0) && (
        <EmptyState
          icon={Landmark}
          title="Nessuna ritenuta da versare"
          description="Le ritenute maturano al pagamento delle fatture in riconciliazione e compaiono qui per il versamento F24."
        />
      )}
    </div>
  );
}
