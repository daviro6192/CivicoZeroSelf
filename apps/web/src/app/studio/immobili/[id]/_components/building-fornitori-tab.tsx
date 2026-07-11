'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { Truck, Star, Plus, Link2, Unlink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { SearchBar } from '@/components/shared/search-bar';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { SUPPLIER_CATEGORY_LABELS, labelFor } from '@/lib/enum-labels';
import { LinkSupplierDialog } from './link-supplier-dialog';

interface SupplierItem {
  id: string;
  company: string;
  contact: string;
  category: string;
  phone: string;
  rating?: number;
  jobsCompleted: number;
}

interface SupplierFilters extends Record<string, string | undefined> {
  buildingId: string;
}

function CompanyCell({ name }: { name: string }): ReactElement {
  return (
    <div className="flex items-center gap-2">
      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Truck className="h-4 w-4 text-primary" />
      </div>
      <span className="font-medium">{name}</span>
    </div>
  );
}

function RatingPill({ rating }: { rating?: number }): ReactElement | null {
  if (rating === undefined) {
    return null;
  }
  return (
    <div className="inline-flex items-center gap-1">
      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
      <span className="font-mono font-medium">{rating}</span>
    </div>
  );
}

function UnlinkButton({ id, onUnlink }: { id: string; onUnlink: (id: string) => void }): ReactElement {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive hover:text-destructive"
      onClick={(e) => {
        e.stopPropagation();
        onUnlink(id);
      }}
    >
      <Unlink className="h-3.5 w-3.5" />
    </Button>
  );
}

function buildColumns(onUnlink: (id: string) => void): DataListColumn<SupplierItem>[] {
  return [
    { header: 'Azienda', cell: (s) => <CompanyCell name={s.company} /> },
    { header: 'Referente', cell: (s) => <span className="text-muted-foreground">{s.contact}</span> },
    {
      header: 'Categoria',
      cell: (s) => <Badge variant="secondary">{labelFor(SUPPLIER_CATEGORY_LABELS, s.category)}</Badge>,
    },
    { header: 'Telefono', cell: (s) => <span className="text-muted-foreground">{s.phone}</span> },
    {
      header: 'Rating',
      cell: (s) => <RatingPill rating={s.rating} />,
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'Lavori',
      cell: (s) => <span className="font-mono">{s.jobsCompleted}</span>,
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'Azioni',
      cell: (s) => <UnlinkButton id={s.id} onUnlink={onUnlink} />,
      className: 'text-right',
      headerClassName: 'text-right',
    },
  ];
}

function makeRenderMobile(onUnlink: (id: string) => void) {
  return function renderMobile(s: SupplierItem): ReactElement {
    return (
      <>
        <div className="flex items-start justify-between gap-2 mb-2">
          <CompanyCell name={s.company} />
          <RatingPill rating={s.rating} />
        </div>
        <p className="text-xs text-muted-foreground truncate">
          {s.contact} &middot; {s.phone}
        </p>
        <div className="flex items-center justify-between gap-2 mt-3">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{labelFor(SUPPLIER_CATEGORY_LABELS, s.category)}</Badge>
            <span className="text-xs text-muted-foreground font-mono">
              {s.jobsCompleted} {s.jobsCompleted === 1 ? 'lavoro' : 'lavori'}
            </span>
          </div>
          <UnlinkButton id={s.id} onUnlink={onUnlink} />
        </div>
      </>
    );
  };
}

function FornitoriToolbar({
  buildingId,
  search,
  onSearch,
  onLinkExisting,
}: {
  buildingId: string;
  search: string;
  onSearch: (s: string) => void;
  onLinkExisting: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <SearchBar value={search} onChange={onSearch} placeholder="Cerca fornitore..." className="sm:flex-1" />
      <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={onLinkExisting}>
        <Link2 className="h-4 w-4 mr-2" />
        Collega esistente
      </Button>
      <Link href={`/studio/fornitori/nuovo?buildingId=${buildingId}`}>
        <Button size="sm" className="w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          Aggiungi fornitore
        </Button>
      </Link>
    </div>
  );
}

interface FornitoriTabProps {
  buildingId: string;
  onNavigate: (path: string) => void;
}

export function FornitoriTab({ buildingId, onNavigate }: FornitoriTabProps): ReactElement {
  const {
    data: suppliers,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    search,
    setSearch,
    setPage,
    reload,
  } = usePaginatedQuery<SupplierItem, SupplierFilters>({
    endpoint: '/suppliers',
    initialFilters: { buildingId },
    errorMessage: 'Errore nel caricamento dei fornitori',
  });
  const [linkOpen, setLinkOpen] = useState(false);

  const handleUnlink = async (id: string): Promise<void> => {
    try {
      await api(`/suppliers/${id}/buildings/${buildingId}`, { method: 'DELETE' });
      toast.success('Fornitore scollegato');
      await reload();
    } catch {}
  };

  return (
    <div className="space-y-4">
      <FornitoriToolbar
        buildingId={buildingId}
        search={search}
        onSearch={setSearch}
        onLinkExisting={() => {
          setLinkOpen(true);
        }}
      />
      {suppliers.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="Nessun fornitore"
          description={search ? 'Nessun risultato per la ricerca.' : 'Nessun fornitore collegato a questo immobile.'}
        />
      ) : (
        <>
          <DataList
            data={suppliers}
            columns={buildColumns((id) => {
              void handleUnlink(id);
            })}
            rowKey={(s) => s.id}
            onRowClick={(s) => {
              onNavigate(`/studio/fornitori/${s.id}?fromBuilding=${buildingId}`);
            }}
            renderMobile={makeRenderMobile((id) => {
              void handleUnlink(id);
            })}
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
        </>
      )}
      <LinkSupplierDialog
        buildingId={buildingId}
        open={linkOpen}
        onOpenChange={setLinkOpen}
        onLinked={() => void reload()}
      />
    </div>
  );
}
