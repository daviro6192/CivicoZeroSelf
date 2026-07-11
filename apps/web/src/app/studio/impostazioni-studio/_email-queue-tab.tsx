'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { SearchBar } from '@/components/shared/search-bar';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { StatsCards, QueueTable, type EmailQueueItem, type QueueStats } from './_email-queue-render';

interface QueueFilters extends Record<string, string | undefined> {
  status: string;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'Tutti gli stati' },
  { value: 'queued', label: 'In coda' },
  { value: 'processing', label: 'In elaborazione' },
  { value: 'sent', label: 'Inviata' },
  { value: 'failed', label: 'Fallita' },
  { value: 'dead', label: 'Morta' },
];

function useQueueStats(): { stats: QueueStats | null; loading: boolean; reload: () => Promise<void> } {
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      setStats(await api<QueueStats>('/studio/email-queue/stats'));
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { stats, loading, reload };
}

export function EmailQueueTab(): ReactElement {
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const query = usePaginatedQuery<EmailQueueItem, QueueFilters>({
    endpoint: '/studio/email-queue',
    initialFilters: { status: 'all' },
    errorMessage: 'Errore nel caricamento della coda email',
  });
  const { stats, loading: statsLoading, reload: reloadStats } = useQueueStats();

  async function handleRetry(id: string): Promise<void> {
    setRetryingId(id);
    try {
      await api(`/studio/email-queue/${id}/retry`, { method: 'POST' });
      toast.success('Email reinserita in coda');
      await Promise.all([query.reload(), reloadStats()]);
    } catch {
    } finally {
      setRetryingId(null);
    }
  }

  const statusFilter = query.filters.status || 'all';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">{String(query.total)} email totali</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void Promise.all([query.reload(), reloadStats()]);
          }}
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Aggiorna
        </Button>
      </div>

      <StatsCards stats={stats} loading={statsLoading} />

      <FiltersBar
        search={<SearchBar value={query.search} onChange={query.setSearch} placeholder="Cerca per destinatario..." />}
        filters={
          <ComboSelect
            value={statusFilter}
            onChange={(v) => {
              query.setFilter('status', v);
            }}
            options={STATUS_OPTIONS}
            placeholder="Tutti gli stati"
            className="shrink-0 w-[220px]"
          />
        }
      />

      <QueueTable
        loading={query.loading}
        items={query.data}
        retryingId={retryingId}
        onRetry={(id) => {
          void handleRetry(id);
        }}
      />

      <PaginationControls
        page={query.page}
        totalPages={query.totalPages}
        total={query.total}
        limit={query.limit}
        hasNext={query.hasNext}
        hasPrev={query.hasPrev}
        onPageChange={query.setPage}
      />
    </div>
  );
}
