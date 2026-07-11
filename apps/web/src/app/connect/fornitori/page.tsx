'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Phone, Mail, Wrench, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { SearchBar } from '@/components/shared/search-bar';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { SupplierPublicDto } from '@civicozero/shared/dto/suppliers';

function SupplierRow({ s }: { s: SupplierPublicDto }): ReactElement {
  return (
    <Link
      href={`/connect/fornitori/${s.id}`}
      className="flex items-center gap-4 p-4 rounded-2xl bg-card border hover:shadow-sm transition-shadow"
    >
      <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
        <Wrench className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <Badge variant="secondary" className="mb-1">
          {s.category}
        </Badge>
        <p className="text-sm font-semibold leading-tight">{s.company}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{s.contact}</p>
      </div>
      <div className="hidden sm:flex flex-col items-end gap-1 shrink-0">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Phone className="h-3 w-3" />
          {s.phone}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Mail className="h-3 w-3" />
          <span className="truncate max-w-[160px]">{s.email}</span>
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
    </Link>
  );
}

export default function FornitoriPage(): ReactElement {
  const {
    data: mySuppliers,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    search,
    setSearch,
    setPage,
  } = usePaginatedQuery<SupplierPublicDto>({
    endpoint: '/suppliers/condomino',
    errorMessage: 'Errore nel caricamento dei fornitori',
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Fornitori Accreditati" description={`${String(total)} fornitori`} />
      <SearchBar value={search} onChange={setSearch} placeholder="Cerca fornitore..." />

      {mySuppliers.length === 0 ? (
        <EmptyState icon={Wrench} title="Nessun fornitore accreditato" />
      ) : (
        <>
          <div className="space-y-2">
            {mySuppliers.map((s) => (
              <SupplierRow key={s.id} s={s} />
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
