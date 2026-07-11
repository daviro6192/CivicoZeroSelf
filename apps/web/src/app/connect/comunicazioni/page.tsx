'use client';

import { type ReactElement, useState } from 'react';
import { Mail } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { CommunicationResponseDto } from '@civicozero/shared/dto/communications';
import { CommunicationDetail, CommunicationListItem } from './_components';

export default function ComunicazioniPage(): ReactElement {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, total, page, limit, totalPages, hasNext, hasPrev, setPage } =
    usePaginatedQuery<CommunicationResponseDto>({
      endpoint: '/communications/received',
      errorMessage: 'Errore nel caricamento delle comunicazioni',
    });

  const selected = data.find((c) => c.id === selectedId);

  if (selected) {
    return (
      <CommunicationDetail
        selected={selected}
        onBack={() => {
          setSelectedId(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Comunicazioni" description={`${String(total)} comunicazioni ricevute`} />

      {data.length === 0 ? (
        <EmptyState icon={Mail} title="Nessuna comunicazione" description="Non hai ricevuto comunicazioni." />
      ) : (
        <>
          <div className="space-y-2">
            {data.map((c) => (
              <CommunicationListItem key={c.id} communication={c} onSelect={setSelectedId} />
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
