'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Wrench, CalendarDays, HardHat } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { PaginationControls } from '@/components/shared/pagination-controls';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';

function SupplierLine({ name, id }: { name?: string; id?: string }): ReactElement | null {
  if (!name) {
    return null;
  }
  if (id) {
    return (
      <Link href={`/connect/fornitori/${id}`} className="flex items-center gap-2 hover:text-primary transition-colors">
        <HardHat className="h-5 w-5" />
        {name}
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <HardHat className="h-5 w-5" />
      {name}
    </div>
  );
}

const priorityConfig: Record<string, { variant: 'destructive' | 'default' | 'secondary'; label: string }> = {
  alta: { variant: 'destructive', label: 'Alta' },
  media: { variant: 'default', label: 'Media' },
  bassa: { variant: 'secondary', label: 'Bassa' },
};

function MaintenanceItem({ m }: { m: MaintenanceResponseDto }): ReactElement {
  return (
    <Link href={`/connect/interventi/${m.id}`} className="block hover:opacity-90 transition-opacity">
      <Card key={m.id}>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant={priorityConfig[m.priority]?.variant ?? 'secondary'}>
              {priorityConfig[m.priority]?.label ?? m.priority}
            </Badge>
            <StatusBadge status={m.status} />
          </div>
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <Wrench className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-xl">{m.title}</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">{m.category}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">{m.description}</p>
          {m.notes && (
            <div className="bg-muted rounded-xl p-4 mb-4">
              <p className="text-sm font-medium mb-1">Note</p>
              <p className="text-sm text-muted-foreground">{m.notes}</p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <SupplierLine name={m.supplierName} id={m.supplierId} />
            {m.scheduledDate && (
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Programmata: {new Date(m.scheduledDate).toLocaleDateString('it-IT')}
              </div>
            )}
            {m.completedDate && (
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Completata: {new Date(m.completedDate).toLocaleDateString('it-IT')}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function InterventiPage(): ReactElement {
  const {
    data: myMaintenances,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    setPage,
  } = usePaginatedQuery<MaintenanceResponseDto>({
    endpoint: '/maintenances',
    errorMessage: 'Errore nel caricamento degli interventi',
  });

  return (
    <div className="space-y-8">
      <PageHeader title="Interventi" description="Interventi di gestione del tuo condominio" />

      {myMaintenances.length === 0 ? (
        <EmptyState icon={Wrench} title="Nessuna manutenzione" description="Non ci sono manutenzioni in programma." />
      ) : (
        <>
          <div className="space-y-6">
            {myMaintenances.map((m) => (
              <MaintenanceItem key={m.id} m={m} />
            ))}
          </div>
          <PaginationControls
            page={page}
            totalPages={totalPages}
            total={total}
            limit={limit}
            hasNext={hasNext}
            hasPrev={hasPrev}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
