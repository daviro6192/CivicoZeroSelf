'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Building2, Tag, Flag, Calendar, Euro, Clock, type LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api-client';

import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';

const PRIORITY_VARIANT: Record<string, 'destructive' | 'warning' | 'default'> = {
  alta: 'destructive',
  media: 'warning',
  bassa: 'default',
};

interface InfoItem {
  icon: LucideIcon;
  label: string;
  value: string;
  badge?: boolean;
  mono?: boolean;
}

function getInfoItems(job: MaintenanceResponseDto): InfoItem[] {
  return [
    { icon: Building2, label: 'Immobile', value: job.buildingName },
    { icon: Tag, label: 'Categoria', value: job.category },
    { icon: Flag, label: 'Priorità', value: job.priority, badge: true },
    {
      icon: Calendar,
      label: 'Data Programmata',
      value: job.scheduledDate ? new Date(job.scheduledDate).toLocaleDateString('it-IT') : '-',
    },
    { icon: Clock, label: 'Data Creazione', value: new Date(job.createdAt).toLocaleDateString('it-IT') },
    {
      icon: Euro,
      label: 'Costo',
      value: (job.cost ?? 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' }),
      mono: true,
    },
  ];
}

function JobDetails({ job }: { job: MaintenanceResponseDto }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dettagli Lavoro</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600 mb-6">
          {job.description ?? `Intervento di ${job.category.toLowerCase()} presso ${job.buildingName}.`}
        </p>
        {job.notes && (
          <div className="p-4 rounded-xl bg-gray-50 mt-4">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Note</p>
            <p className="text-sm text-gray-700">{job.notes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function InfoPanel({ job }: { job: MaintenanceResponseDto }): ReactElement {
  const infoItems = getInfoItems(job);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Informazioni</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <span className="text-sm text-gray-500">Stato</span>
            <StatusBadge status={job.status} />
          </div>
          {infoItems.map((item) => (
            <div key={item.label} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <div className="flex items-center gap-2">
                <item.icon className="h-4 w-4 text-gray-400 shrink-0" />
                <span className="text-sm text-gray-500">{item.label}</span>
              </div>
              {item.badge ? (
                <Badge variant={PRIORITY_VARIANT[item.value] ?? 'default'} className="self-start sm:self-auto">
                  {item.value.charAt(0).toUpperCase() + item.value.slice(1)}
                </Badge>
              ) : (
                <span className={`text-sm font-medium text-gray-800 break-words ${item.mono ? 'font-mono' : ''}`}>
                  {item.value}
                </span>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function SupplierJobDetailPage(): ReactElement {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [job, setJob] = useState<MaintenanceResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const m = await api<MaintenanceResponseDto>(`/maintenances/${id}`);
      setJob(m);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Caricamento...</div>;
  }

  if (!job) {
    return (
      <div className="text-center py-16">
        <p className="text-lg text-gray-500">Lavoro non trovato</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={job.title}
        breadcrumbs={[{ label: 'I Miei Lavori', href: '/fornitore/lavori' }, { label: job.title }]}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <JobDetails job={job} />
        </div>
        <div className="space-y-6">
          <InfoPanel job={job} />
        </div>
      </div>
    </div>
  );
}
