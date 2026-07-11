'use client';

import { type ReactElement, useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Wrench, CalendarDays, HardHat, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { MaintenanceAttachmentsCard } from '@/components/shared/maintenance-attachments-card';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';
import { api } from '@/lib/api-client';

function formatDate(iso?: string): string {
  if (!iso) {
    return '-';
  }
  return new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
}

function InfoRow({ label, value }: { label: string; value: string }): ReactElement {
  return (
    <div className="flex justify-between gap-3 py-2 border-b last:border-b-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-right">{value}</span>
    </div>
  );
}

function MaintenanceDetailCard({ m }: { m: MaintenanceResponseDto }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wrench className="h-5 w-5" />
          {m.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        <InfoRow label="Stato" value={m.status} />
        <InfoRow label="Priorità" value={m.priority} />
        <InfoRow label="Categoria" value={m.category} />
        {m.supplierName !== undefined && <InfoRow label="Fornitore" value={m.supplierName} />}
        <InfoRow label="Data programmata" value={formatDate(m.scheduledDate)} />
        <InfoRow label="Data inizio" value={formatDate(m.startedAt)} />
        <InfoRow label="Data completamento" value={formatDate(m.completedDate)} />
      </CardContent>
    </Card>
  );
}

function DescriptionCard({ text }: { text?: string }): ReactElement | null {
  if (!text) {
    return null;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5" />
          Descrizione
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{text}</p>
      </CardContent>
    </Card>
  );
}

function SupplierLine({ name, id }: { name?: string; id?: string }): ReactElement | null {
  if (!name) {
    return null;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HardHat className="h-5 w-5" />
          Fornitore
        </CardTitle>
      </CardHeader>
      <CardContent>
        {id ? (
          <a href={`/connect/fornitori/${id}`} className="text-sm font-medium hover:text-primary transition-colors">
            {name}
          </a>
        ) : (
          <span className="text-sm font-medium">{name}</span>
        )}
      </CardContent>
    </Card>
  );
}

function useDetail(id: string): { m: MaintenanceResponseDto | null; loading: boolean; notFound: boolean } {
  const [m, setM] = useState<MaintenanceResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setM(await api<MaintenanceResponseDto>(`/maintenances/${id}`));
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);
  return { m, loading, notFound };
}

export default function ConnectMaintenanceDetailPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { m, loading, notFound } = useDetail(id);

  if (loading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Caricamento...</div>;
  }
  if (notFound || !m) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Intervento non trovato"
        actionLabel="Torna alla lista"
        onAction={() => {
          router.push('/connect/interventi');
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={m.title}
        breadcrumbs={[{ label: 'Interventi', href: '/connect/interventi' }, { label: m.title }]}
        actions={
          <Badge variant="secondary" className="hidden sm:inline-flex">
            {m.buildingName}
          </Badge>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <MaintenanceDetailCard m={m} />
          <DescriptionCard text={m.description} />
        </div>
        <div className="space-y-6">
          <SupplierLine name={m.supplierName} id={m.supplierId} />
          <MaintenanceAttachmentsCard maintenanceId={id} buildingId={m.buildingId} canEdit={false} />
        </div>
      </div>
    </div>
  );
}
