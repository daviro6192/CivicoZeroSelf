'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Building2, Plus, Loader2, Upload, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { api, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { BuildingsTable } from './_components';

interface BuildingItem {
  id: string;
  name: string;
  address: string;
  city: string;
  unitsCount: number;
  actualUnitsCount?: number;
  balance: number;
  delinquencyTotal: number;
  notificationCount?: number;
  isActive?: boolean;
}

type BuildingStatus = 'active' | 'archived';

function buildDescription(archived: boolean, total: number): string {
  if (archived) {
    return `${String(total)} ${total === 1 ? 'immobile archiviato' : 'immobili archiviati'}`;
  }
  return `${String(total)} ${total === 1 ? 'immobile gestito' : 'immobili gestiti'}`;
}

function restoreErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'PLAN_LIMIT_REACHED') {
      return 'Limite immobili del piano raggiunto. Aggiorna il piano per ripristinare.';
    }
    if (error.code === 'BUILDING_ALREADY_ACTIVE') {
      return 'Immobile già attivo.';
    }
  }
  return "Impossibile ripristinare l'immobile.";
}

function StatusToggle({
  status,
  onChange,
}: {
  status: BuildingStatus;
  onChange: (s: BuildingStatus) => void;
}): ReactElement {
  return (
    <div className="inline-flex rounded-lg border bg-muted/30 p-1">
      <button
        type="button"
        onClick={() => {
          onChange('active');
        }}
        className={cn(
          'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
          status === 'active' ? 'bg-background shadow-sm' : 'text-muted-foreground',
        )}
      >
        Attivi
      </button>
      <button
        type="button"
        onClick={() => {
          onChange('archived');
        }}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
          status === 'archived' ? 'bg-background shadow-sm' : 'text-muted-foreground',
        )}
      >
        <Archive className="h-3.5 w-3.5" />
        Archiviati
      </button>
    </div>
  );
}

function HeaderActions(): ReactElement {
  return (
    <div className="flex gap-2 w-full sm:w-auto">
      <Link href="/studio/immobili/import" className="w-full sm:w-auto">
        <Button variant="outline" className="w-full sm:w-auto">
          <Upload className="h-4 w-4 mr-2" />
          Importa file
        </Button>
      </Link>
      <Link href="/studio/immobili/nuovo" className="w-full sm:w-auto">
        <Button className="w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          Nuovo Immobile
        </Button>
      </Link>
    </div>
  );
}

function BuildingsContent({
  loading,
  buildings,
  archived,
  onRowClick,
  onRestore,
}: {
  loading: boolean;
  buildings: BuildingItem[];
  archived: boolean;
  onRowClick: (id: string) => void;
  onRestore: (id: string) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (buildings.length === 0) {
    return (
      <EmptyState
        icon={archived ? Archive : Building2}
        title={archived ? 'Nessun immobile archiviato' : 'Nessun immobile trovato'}
        description={
          archived ? 'Gli immobili archiviati compariranno qui.' : 'Prova a modificare i criteri di ricerca.'
        }
      />
    );
  }
  return <BuildingsTable filtered={buildings} onRowClick={onRowClick} archived={archived} onRestore={onRestore} />;
}

export default function BuildingsPage(): ReactElement {
  const router = useRouter();
  const {
    data: buildings,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    loading,
    search,
    filters,
    setSearch,
    setFilter,
    setPage,
    reload,
  } = usePaginatedQuery<BuildingItem, { status: BuildingStatus }>({
    endpoint: '/buildings',
    initialFilters: { status: 'active' },
    errorMessage: 'Errore nel caricamento degli immobili',
  });

  const archived = filters.status === 'archived';

  const handleRestore = async (id: string): Promise<void> => {
    try {
      await api(`/buildings/${id}/restore`, { method: 'POST', silent: true });
      toast.success('Immobile ripristinato');
      await reload();
    } catch (error) {
      toast.error(restoreErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader title="Immobili" description={buildDescription(archived, total)} actions={<HeaderActions />} />

      <div className="mb-4">
        <StatusToggle
          status={filters.status}
          onChange={(s) => {
            setFilter('status', s);
          }}
        />
      </div>

      <div className="mb-6">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Cerca per nome, indirizzo o città..."
          className="w-full"
        />
      </div>

      <BuildingsContent
        loading={loading}
        buildings={buildings}
        archived={archived}
        onRowClick={(id) => {
          router.push(`/studio/immobili/${id}`);
        }}
        onRestore={(id) => {
          void handleRestore(id);
        }}
      />
      <PaginationControls
        page={page}
        totalPages={totalPages}
        total={total}
        limit={limit}
        hasNext={hasNext}
        hasPrev={hasPrev}
        onPageChange={setPage}
      />
    </div>
  );
}
