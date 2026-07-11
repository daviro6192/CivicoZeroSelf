'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Zap, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';
import { MaintenanceTable } from '../../../interventi/_components';

interface SupplyFilters extends Record<string, string | undefined> {
  buildingId: string;
  kind: string;
}

interface FornitureTabProps {
  buildingId: string;
}

export function FornitureTab({ buildingId }: FornitureTabProps): ReactElement {
  const {
    data: supplies,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    setPage,
  } = usePaginatedQuery<MaintenanceResponseDto, SupplyFilters>({
    endpoint: '/maintenances',
    initialFilters: { buildingId, kind: 'fornitura' },
    errorMessage: 'Errore nel caricamento delle forniture',
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link href={`/studio/forniture/nuova?buildingId=${buildingId}`}>
          <Button size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Nuova fornitura
          </Button>
        </Link>
      </div>
      {supplies.length === 0 ? (
        <EmptyState icon={Zap} title="Nessuna fornitura" description="Nessuna utenza collegata a questo immobile." />
      ) : (
        <>
          <MaintenanceTable items={supplies} basePath="/studio/forniture" />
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
