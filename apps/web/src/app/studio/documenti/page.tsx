'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Upload, FileText, Loader2 } from 'lucide-react';
import type { DocumentResponseDto } from '@civicozero/shared/dto/documents';
import { DOCUMENT_CATEGORIES } from '@civicozero/shared/types/enums';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FiltersBar } from '@/components/shared/filters-bar';
import { AiAnalyzeDocumentTrigger } from '@/components/shared/ai-analyze-document-trigger';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { DocumentsTable } from './_components';

interface DocumentFilters extends Record<string, string | undefined> {
  category: string;
  buildingId: string;
}

function DocumentsList({ loading, documents }: { loading: boolean; documents: DocumentResponseDto[] }): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (documents.length === 0) {
    return <EmptyState icon={FileText} title="Nessun documento trovato" />;
  }
  return <DocumentsTable filtered={documents} />;
}

function HeaderActions(): ReactElement {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
      <AiAnalyzeDocumentTrigger className="w-full sm:w-auto" />
      <Link href="/studio/documenti/upload" className="w-full sm:w-auto">
        <Button className="w-full sm:w-auto">
          <Upload className="h-4 w-4 mr-2" />
          Carica Documento
        </Button>
      </Link>
    </div>
  );
}

interface DocumentFiltersProps {
  search: string;
  setSearch: (v: string) => void;
  filters: DocumentFilters;
  setFilter: (k: keyof DocumentFilters, v: string) => void;
  buildings: { id: string; name: string }[];
}

function DocumentFilters({ search, setSearch, filters, setFilter, buildings }: DocumentFiltersProps): ReactElement {
  return (
    <FiltersBar
      search={<SearchBar value={search} onChange={setSearch} placeholder="Cerca documento..." />}
      filters={
        <>
          <ComboSelect
            value={filters.category}
            onChange={(v) => {
              setFilter('category', v);
            }}
            options={[
              { value: 'all', label: 'Tutte le categorie' },
              ...DOCUMENT_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
            placeholder="Tutte le categorie"
            className="shrink-0 w-[180px]"
          />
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
            className="shrink-0 w-[200px]"
          />
        </>
      }
    />
  );
}

export default function DocumentsPage(): ReactElement {
  const buildings = useBuildingOptions();
  const {
    data: documents,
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
  } = usePaginatedQuery<DocumentResponseDto, DocumentFilters>({
    endpoint: '/documents',
    initialFilters: { category: 'all', buildingId: 'all' },
    errorMessage: 'Errore nel caricamento dei documenti',
  });

  return (
    <div>
      <PageHeader title="Documenti" description={`${String(total)} documenti totali`} actions={<HeaderActions />} />
      <DocumentFilters
        search={search}
        setSearch={setSearch}
        filters={filters}
        setFilter={setFilter}
        buildings={buildings}
      />
      <DocumentsList loading={loading} documents={documents} />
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
