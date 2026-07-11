'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertCircle, Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { MaintenanceAttachmentsCard } from '@/components/shared/maintenance-attachments-card';
import { MaintenanceTransactionsCard } from '@/components/shared/maintenance-transactions-card';
import { Button } from '@/components/ui/button';
import { useContextBreadcrumbPrefix } from '@/hooks/use-context-breadcrumb';
import { api, ApiClientError } from '@/lib/api-client';
import { toast } from 'sonner';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';
import type { SupplierResponseDto } from '@civicozero/shared/dto/suppliers';
import {
  MaintenanceInfoCard,
  DescriptionCard,
  NotesCard,
  TimelineCard,
  SupplierContactCard,
  StatusTransitionCard,
} from './_components';

function useMaintenanceDetail(id: string): {
  maintenance: MaintenanceResponseDto | null;
  supplier: SupplierResponseDto | undefined;
  setMaintenance: (m: MaintenanceResponseDto) => void;
  loading: boolean;
  notFound: boolean;
} {
  const [maintenance, setMaintenance] = useState<MaintenanceResponseDto | null>(null);
  const [supplier, setSupplier] = useState<SupplierResponseDto | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    try {
      const m = await api<MaintenanceResponseDto>(`/maintenances/${id}`);
      setMaintenance(m);
      if (m.supplierId) {
        try {
          setSupplier(await api<SupplierResponseDto>(`/suppliers/${m.supplierId}`, { silent: true }));
        } catch {
          /* fornitore orfano: ignoro, mostro Non assegnato */
        }
      }
    } catch (e) {
      if (e instanceof ApiClientError && e.statusCode === 404) {
        setNotFound(true);
      } else {
      }
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  return { maintenance, supplier, setMaintenance, loading, notFound };
}

function DetailActions({
  id,
  deleting,
  onDelete,
}: {
  id: string;
  deleting: boolean;
  onDelete: () => void;
}): ReactElement {
  return (
    <div className="flex items-center gap-2">
      <a
        href={`/studio/interventi/${id}/modifica`}
        aria-label="Modifica"
        className="inline-flex items-center justify-center gap-2 h-9 px-2.5 sm:px-4 text-xs font-medium rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
      >
        <Pencil className="h-4 w-4 sm:mr-2" />
        <span className="hidden sm:inline">Modifica</span>
      </a>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={deleting}
        onClick={onDelete}
        aria-label="Elimina"
        className="px-2.5 sm:px-4"
      >
        <Trash2 className="h-4 w-4 sm:mr-2" />
        <span className="hidden sm:inline">Elimina</span>
      </Button>
    </div>
  );
}

function useDetailActions(
  id: string,
  setMaintenance: (m: MaintenanceResponseDto) => void,
): {
  deleting: boolean;
  handleDelete: () => void;
  handleStatusChange: (s: string) => void;
} {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const handleDelete = (): void => {
    if (!confirm('Sei sicuro di voler eliminare questa manutenzione?')) {
      return;
    }
    setDeleting(true);
    void api(`/maintenances/${id}`, { method: 'DELETE' })
      .then(() => {
        toast.success('Intervento eliminato');
        router.push('/studio/interventi');
      })
      .catch(() => {})
      .finally(() => {
        setDeleting(false);
      });
  };
  const handleStatusChange = (newStatus: string): void => {
    void api<MaintenanceResponseDto>(`/maintenances/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    })
      .then((m) => {
        setMaintenance(m);
        toast.success('Stato aggiornato');
      })
      .catch(() => {});
  };
  return { deleting, handleDelete, handleStatusChange };
}

export default function MaintenanceDetailPage(): ReactElement {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { maintenance, supplier, setMaintenance, loading, notFound } = useMaintenanceDetail(id);
  const { deleting, handleDelete, handleStatusChange } = useDetailActions(id, setMaintenance);
  const ctxPrefix = useContextBreadcrumbPrefix();

  if (loading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Caricamento...</div>;
  }
  if (notFound || !maintenance) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Intervento non trovato"
        actionLabel="Torna alla lista"
        onAction={() => {
          router.push('/studio/interventi');
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={maintenance.title}
        breadcrumbs={
          ctxPrefix
            ? [...ctxPrefix, { label: maintenance.title }]
            : [{ label: 'Interventi', href: '/studio/interventi' }, { label: maintenance.title }]
        }
        actions={<DetailActions id={id} deleting={deleting} onDelete={handleDelete} />}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <MaintenanceInfoCard maintenance={maintenance} supplier={supplier} />
          <DescriptionCard text={maintenance.description} />
          {maintenance.notes && <NotesCard text={maintenance.notes} />}
          <MaintenanceAttachmentsCard maintenanceId={id} buildingId={maintenance.buildingId} canEdit />
          <MaintenanceTransactionsCard maintenanceId={id} buildingId={maintenance.buildingId} canEdit />
        </div>
        <div className="space-y-6">
          <StatusTransitionCard currentStatus={maintenance.status} onTransition={handleStatusChange} />
          <TimelineCard maintenance={maintenance} />
          {supplier && <SupplierContactCard supplier={supplier} />}
        </div>
      </div>
    </div>
  );
}
