'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Send, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import type { DelinquencyResponseDto } from '@civicozero/shared/dto/delinquency';
import { DelinquencyInfoCard, NotificationHistoryCard } from './_components';

function useDelinquencyDetail(id: string | null): {
  delinquency: DelinquencyResponseDto | null;
  loading: boolean;
  notifying: boolean;
  notify: () => Promise<void>;
} {
  const [delinquency, setDelinquency] = useState<DelinquencyResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifying, setNotifying] = useState(false);

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api<DelinquencyResponseDto>(`/delinquencies/${id}`);
      setDelinquency(data);
    } catch {
      setDelinquency(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const notify = useCallback(async () => {
    if (!id) {
      return;
    }
    setNotifying(true);
    try {
      await api(`/delinquencies/${id}/notify`, { method: 'POST' });
      toast.success('Sollecito inviato');
      await load();
    } catch {
    } finally {
      setNotifying(false);
    }
  }, [id, load]);

  return { delinquency, loading, notifying, notify };
}

export default function DelinquencyDetailPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : null;
  const { delinquency, loading, notifying, notify } = useDelinquencyDetail(id);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!delinquency) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Morosità non trovata"
        actionLabel="Torna alla lista"
        onAction={() => {
          router.push('/studio/morosita');
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={delinquency.condominoName}
        breadcrumbs={[{ label: 'Morosità', href: '/studio/morosita' }, { label: delinquency.condominoName }]}
        actions={
          <Button
            disabled={notifying}
            onClick={() => {
              void notify();
            }}
          >
            {notifying ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
            Invia Sollecito
          </Button>
        }
      />

      <DelinquencyInfoCard
        condominoName={delinquency.condominoName}
        buildingName={delinquency.buildingName}
        totalOwed={delinquency.totalOwed}
        monthsOverdue={delinquency.monthsOverdue}
        lastPaymentDate={delinquency.lastPaymentDate ?? null}
        status={delinquency.status}
      />

      <NotificationHistoryCard notificationsSent={delinquency.notificationsSent} />
    </div>
  );
}
