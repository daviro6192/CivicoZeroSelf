'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { MaintenanceAttachmentsCard } from '@/components/shared/maintenance-attachments-card';
import { MaintenanceTransactionsCard } from '@/components/shared/maintenance-transactions-card';
import { Button } from '@/components/ui/button';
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
} from '../../interventi/[id]/_components';

function useSupplyDetail(id: string): {
  supply: MaintenanceResponseDto | null;
  supplier: SupplierResponseDto | undefined;
  setSupply: (m: MaintenanceResponseDto) => void;
  loading: boolean;
  notFound: boolean;
} {
  const [supply, setSupply] = useState<MaintenanceResponseDto | null>(null);
  const [supplier, setSupplier] = useState<SupplierResponseDto | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    try {
      const m = await api<MaintenanceResponseDto>(`/maintenances/${id}`);
      setSupply(m);
      if (m.supplierId) {
        try {
          setSupplier(await api<SupplierResponseDto>(`/suppliers/${m.supplierId}`));
        } catch {
          /* */
        }
      }
    } catch (e) {
      if (e instanceof ApiClientError && e.statusCode === 404) {
        setNotFound(true);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  return { supply, supplier, setSupply, loading, notFound };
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
      <Link href={`/studio/forniture/${id}/modifica`} aria-label="Modifica">
        <Button variant="outline" size="sm" className="px-2.5 sm:px-4">
          <Pencil className="h-4 w-4 sm:mr-2" />
          <span className="hidden sm:inline">Modifica</span>
        </Button>
      </Link>
      <Button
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
  setSupply: (m: MaintenanceResponseDto) => void,
): {
  deleting: boolean;
  handleDelete: () => void;
  handleStatusChange: (s: string) => void;
} {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const handleDelete = (): void => {
    if (!confirm('Sei sicuro di voler eliminare questa fornitura?')) {
      return;
    }
    setDeleting(true);
    void api(`/maintenances/${id}`, { method: 'DELETE' })
      .then(() => {
        toast.success('Fornitura eliminata');
        router.push('/studio/forniture');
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
        setSupply(m);
        toast.success('Stato aggiornato');
      })
      .catch(() => {});
  };
  return { deleting, handleDelete, handleStatusChange };
}

export default function SupplyDetailPage(): ReactElement {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { supply, supplier, setSupply, loading, notFound } = useSupplyDetail(id);
  const { deleting, handleDelete, handleStatusChange } = useDetailActions(id, setSupply);

  if (loading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Caricamento...</div>;
  }
  if (notFound || !supply) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Fornitura non trovata"
        actionLabel="Torna alla lista"
        onAction={() => {
          router.push('/studio/forniture');
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={supply.title}
        breadcrumbs={[{ label: 'Forniture', href: '/studio/forniture' }, { label: supply.title }]}
        actions={<DetailActions id={id} deleting={deleting} onDelete={handleDelete} />}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <MaintenanceInfoCard maintenance={supply} supplier={supplier} />
          <DescriptionCard text={supply.description} />
          {supply.notes && <NotesCard text={supply.notes} />}
          <MaintenanceAttachmentsCard maintenanceId={id} buildingId={supply.buildingId} canEdit />
          <MaintenanceTransactionsCard maintenanceId={id} buildingId={supply.buildingId} canEdit />
        </div>
        <div className="space-y-6">
          <StatusTransitionCard currentStatus={supply.status} onTransition={handleStatusChange} />
          <TimelineCard maintenance={supply} />
          {supplier && <SupplierContactCard supplier={supplier} />}
        </div>
      </div>
    </div>
  );
}
