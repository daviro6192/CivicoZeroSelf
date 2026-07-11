'use client';

import { type ReactElement } from 'react';
import { Building2, MapPin, Home } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { BuildingResponseDto } from '@civicozero/shared/dto/buildings';

function BuildingCard({ building }: { building: BuildingResponseDto }): ReactElement {
  return (
    <Card className="h-full">
      <CardContent className="pt-6">
        <div className="flex items-start gap-3 mb-3">
          <div className="h-10 w-10 rounded-2xl bg-primary-100 flex items-center justify-center">
            <Building2 className="h-5 w-5 text-primary-500" />
          </div>
        </div>
        <h3 className="text-lg font-semibold text-gray-800 mb-1">{building.name}</h3>
        <p className="text-sm text-gray-500 flex items-center gap-1 mb-4">
          <MapPin className="h-3.5 w-3.5" />
          {building.address}
        </p>
        <div className="flex items-center gap-4 pt-4 border-t border-gray-100">
          <div className="flex items-center gap-1.5 text-gray-600">
            <Home className="h-4 w-4 text-gray-400" />
            <span className="text-sm font-medium">{String(building.unitsCount)} unità</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function StaffBuildingsPage(): ReactElement {
  const {
    data: buildings,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    search,
    setSearch,
    setPage,
  } = usePaginatedQuery<BuildingResponseDto>({
    endpoint: '/buildings',
    errorMessage: 'Errore nel caricamento degli immobili',
  });

  return (
    <div>
      <PageHeader
        title="Immobili"
        description={`${String(total)} ${total === 1 ? 'immobile gestito' : 'immobili gestiti'}`}
      />
      <div className="mb-6">
        <SearchBar value={search} onChange={setSearch} placeholder="Cerca per nome, indirizzo o città..." />
      </div>
      {buildings.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nessun immobile trovato"
          description="Prova a modificare i criteri di ricerca."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {buildings.map((b) => (
              <BuildingCard key={b.id} building={b} />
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
