'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Truck, Plus, Loader2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { SuppliersTable } from './_components';

interface SupplierItem {
  id: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  piva: string;
  category: string;
  rating?: number;
  ratingsCount: number;
  jobsCompleted: number;
}

interface SupplierFilters extends Record<string, string | undefined> {
  category: string;
  buildingId: string;
}

function SuppliersContent({
  loading,
  suppliers,
  onRowClick,
}: {
  loading: boolean;
  suppliers: SupplierItem[];
  onRowClick: (id: string) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (suppliers.length === 0) {
    return <EmptyState icon={Truck} title="Nessun fornitore trovato" description="Prova a modificare i filtri." />;
  }
  return <SuppliersTable filtered={suppliers} onRowClick={onRowClick} />;
}

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'Tutte le categorie' },
  { value: 'idraulica', label: 'Idraulica' },
  { value: 'elettricista', label: 'Elettricista' },
  { value: 'pulizie', label: 'Pulizie' },
  { value: 'ascensori', label: 'Ascensori' },
  { value: 'giardinaggio', label: 'Giardinaggio' },
  { value: 'edilizia', label: 'Edilizia' },
  { value: 'altro', label: 'Altro' },
];

function SuppliersFilters({
  filters,
  buildings,
  setFilter,
}: {
  filters: SupplierFilters;
  buildings: { id: string; name: string }[];
  setFilter: <K extends keyof SupplierFilters>(key: K, value: SupplierFilters[K]) => void;
}): ReactElement {
  return (
    <div className="flex flex-col sm:flex-row gap-2 shrink-0">
      <ComboSelect
        value={filters.buildingId}
        onChange={(v) => {
          setFilter('buildingId', v);
        }}
        options={[
          { value: 'all', label: 'Tutti gli immobili' },
          ...buildings.map((b) => ({ value: b.id, label: b.name })),
        ]}
        placeholder="Tutti gli immobili"
        searchable
        className="w-full sm:w-[220px]"
      />
      <ComboSelect
        value={filters.category}
        onChange={(v) => {
          setFilter('category', v);
        }}
        options={CATEGORY_OPTIONS}
        placeholder="Tutte le categorie"
        className="w-full sm:w-[200px]"
      />
    </div>
  );
}

export default function SuppliersPage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildingOptions();
  const {
    data: suppliers,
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
  } = usePaginatedQuery<SupplierItem, SupplierFilters>({
    endpoint: '/suppliers',
    initialFilters: { category: 'all', buildingId: 'all' },
    errorMessage: 'Errore nel caricamento dei fornitori',
  });

  return (
    <div>
      <PageHeader
        title="Fornitori"
        description={`${String(total)} fornitori registrati`}
        actions={
          <div className="flex gap-2">
            <Link href="/studio/fornitori/import">
              <Button variant="outline">
                <Upload className="h-4 w-4 mr-2" />
                Importa file
              </Button>
            </Link>
            <Link href="/studio/fornitori/nuovo">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nuovo Fornitore
              </Button>
            </Link>
          </div>
        }
      />
      <FiltersBar
        search={<SearchBar value={search} onChange={setSearch} placeholder="Cerca fornitore..." />}
        filters={<SuppliersFilters filters={filters} buildings={buildings} setFilter={setFilter} />}
      />
      <SuppliersContent
        loading={loading}
        suppliers={suppliers}
        onRowClick={(id) => {
          router.push(`/studio/fornitori/${id}`);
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
