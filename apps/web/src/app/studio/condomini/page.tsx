'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Users, Plus, Loader2, MoreVertical, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import { BulkImportLink } from '@/components/shared/bulk-import-link';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { CondominiTable } from './_components';

interface CondominoItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  buildingId: string;
  buildingName?: string;
  millesimi: number;
  isDelinquent?: boolean;
  sharingMethod?: 'email' | 'cartaceo';
  hasUnit?: boolean;
  units?: { unitNumber: string }[];
}

interface CondominiFilters extends Record<string, string | undefined> {
  buildingId: string;
}

function CondominiContent({
  loading,
  condomini,
  onRowClick,
}: {
  loading: boolean;
  condomini: CondominoItem[];
  onRowClick: (id: string) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (condomini.length === 0) {
    return (
      <EmptyState icon={Users} title="Nessun condomino trovato" description="Prova a modificare i filtri di ricerca." />
    );
  }
  return <CondominiTable filtered={condomini} onRowClick={onRowClick} />;
}

function HeaderActions(): ReactElement {
  return (
    <>
      <div className="hidden sm:flex items-center gap-2 flex-wrap">
        <BulkImportLink />
        <Link href="/studio/condomini/nuovo">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Aggiungi Condomino
          </Button>
        </Link>
      </div>
      <div className="sm:hidden flex items-center gap-2">
        <Link href="/studio/condomini/nuovo">
          <Button size="icon" aria-label="Aggiungi Condomino">
            <Plus className="h-4 w-4" />
          </Button>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Altre azioni">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href="/studio/condomini/import">
                <Upload className="h-4 w-4 mr-2" />
                Importa file
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

export default function CondominiPage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildingOptions();
  const {
    data: condomini,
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
  } = usePaginatedQuery<CondominoItem, CondominiFilters>({
    endpoint: '/condomini',
    initialFilters: { buildingId: 'all' },
    errorMessage: 'Errore nel caricamento dei condomini',
  });

  const notAssignedCount = condomini.filter((c) => c.hasUnit === false).length;

  return (
    <div>
      <PageHeader title="Condomini" description={`${String(total)} condomini totali`} actions={<HeaderActions />} />
      {notAssignedCount > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {notAssignedCount === 1
            ? '1 condomino non è assegnato a nessuna unità: non può accedere al portale finché non gli assegni un’unità.'
            : `${String(notAssignedCount)} condomini non sono assegnati a nessuna unità: non possono accedere al portale finché non gli assegni un’unità.`}
        </div>
      )}
      <FiltersBar
        search={<SearchBar value={search} onChange={setSearch} placeholder="Cerca per nome, email..." />}
        filters={
          <ComboSelect
            value={filters.buildingId}
            onChange={(v) => {
              setFilter('buildingId', v);
            }}
            options={[
              { value: 'all', label: 'Tutti gli immobili' },
              ...buildings.map((b) => ({ value: b.id, label: b.name })),
            ]}
            searchable
            placeholder="Tutti gli immobili"
            className="shrink-0 w-[220px]"
          />
        }
      />
      <CondominiContent
        loading={loading}
        condomini={condomini}
        onRowClick={(id) => {
          router.push(`/studio/condomini/${id}`);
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
