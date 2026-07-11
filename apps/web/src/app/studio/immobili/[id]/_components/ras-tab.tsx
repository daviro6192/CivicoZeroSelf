'use client';

import { type ReactElement } from 'react';
import { ShieldCheck, Download, Upload } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { DocumentResponseDto } from '@civicozero/shared/dto/documents';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface RasFilters extends Record<string, string | undefined> {
  buildingId: string;
  category: string;
}

interface RasTabProps {
  buildingId: string;
  onNavigate: (path: string) => void;
  onDownload: (id: string, name: string) => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' });
}

function expiryTone(daysLeft: number): string {
  if (daysLeft < 0) {
    return 'text-red-700 bg-red-50 border-red-200';
  }
  if (daysLeft <= 30) {
    return 'text-amber-700 bg-amber-50 border-amber-200';
  }
  return 'text-emerald-700 bg-emerald-50 border-emerald-200';
}

function ExpiryBadge({ expirationDate }: { expirationDate?: string }): ReactElement {
  if (!expirationDate) {
    return <span className="text-xs text-muted-foreground">Nessuna scadenza</span>;
  }
  const daysLeft = Math.ceil((new Date(expirationDate).getTime() - Date.now()) / MS_PER_DAY);
  const label =
    daysLeft < 0
      ? `Scaduto il ${formatDate(expirationDate)}`
      : `Scade il ${formatDate(expirationDate)} (${String(daysLeft)} gg)`;
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] ${expiryTone(daysLeft)}`}>
      {label}
    </span>
  );
}

function RasRow({
  doc,
  buildingId,
  onNavigate,
  onDownload,
}: {
  doc: DocumentResponseDto;
  buildingId: string;
  onNavigate: (path: string) => void;
  onDownload: (id: string, name: string) => void;
}): ReactElement {
  return (
    <div
      className="flex items-center justify-between p-3 rounded-xl bg-background border hover:shadow-sm transition-all cursor-pointer"
      onClick={() => {
        onNavigate(`/studio/documenti/${doc.id}?fromBuilding=${buildingId}`);
      }}
    >
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <ShieldCheck className="h-4 w-4 text-primary" />
        </div>
        <div>
          <p className="text-sm font-medium">{doc.name}</p>
          <div className="mt-0.5">
            <ExpiryBadge expirationDate={doc.expirationDate} />
          </div>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={(e) => {
          e.stopPropagation();
          onDownload(doc.id, doc.name);
        }}
      >
        <Download className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function RasTab({ buildingId, onNavigate, onDownload }: RasTabProps): ReactElement {
  const {
    data: docs,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    setPage,
  } = usePaginatedQuery<DocumentResponseDto, RasFilters>({
    endpoint: '/documents',
    initialFilters: { buildingId, category: 'sicurezza' },
    errorMessage: 'Errore nel caricamento del registro sicurezza',
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Documenti di sicurezza dello stabile con le relative scadenze.</p>
        <Link href={`/studio/documenti/upload?buildingId=${buildingId}&category=sicurezza`} className="flex-shrink-0">
          <Button className="w-full sm:w-auto">
            <Upload className="h-4 w-4 mr-2" />
            Nuovo documento
          </Button>
        </Link>
      </div>
      {docs.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Nessun documento di sicurezza" />
      ) : (
        <>
          <div className="space-y-2">
            {docs.map((doc) => (
              <RasRow key={doc.id} doc={doc} buildingId={buildingId} onNavigate={onNavigate} onDownload={onDownload} />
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
