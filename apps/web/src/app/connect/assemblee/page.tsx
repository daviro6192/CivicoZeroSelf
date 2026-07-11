'use client';

import { type ReactElement } from 'react';
import { CalendarDays } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { PaginationControls } from '@/components/shared/pagination-controls';
import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { AssemblyCard, PastAssemblyCard } from './_components';

interface AssemblyFilters extends Record<string, string | undefined> {
  bucket: string;
}

function AssembliesGrid({ items, past }: { items: AssemblyResponseDto[]; past: boolean }): ReactElement {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {items.map((assembly) =>
        past ? (
          <PastAssemblyCard key={assembly.id} assembly={assembly} />
        ) : (
          <AssemblyCard key={assembly.id} assembly={assembly} />
        ),
      )}
    </div>
  );
}

function AssembliesSection({ bucket }: { bucket: 'upcoming' | 'past' }): ReactElement {
  const {
    data: items,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    setPage,
  } = usePaginatedQuery<AssemblyResponseDto, AssemblyFilters>({
    endpoint: '/assemblies',
    initialFilters: { bucket },
    errorMessage: 'Errore nel caricamento delle assemblee',
  });

  if (items.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="Nessuna assemblea"
        description={bucket === 'upcoming' ? 'Non ci sono assemblee programmate.' : 'Non ci sono assemblee passate.'}
      />
    );
  }

  return (
    <>
      <AssembliesGrid items={items} past={bucket === 'past'} />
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
  );
}

export default function AssembleePage(): ReactElement {
  return (
    <div className="space-y-8">
      <PageHeader title="Assemblee" description="Assemblee del tuo condominio" />

      <Tabs defaultValue="upcoming">
        <TabsList className="mb-6">
          <TabsTrigger value="upcoming">Prossime</TabsTrigger>
          <TabsTrigger value="past">Passate</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming">
          <AssembliesSection bucket="upcoming" />
        </TabsContent>
        <TabsContent value="past">
          <AssembliesSection bucket="past" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
