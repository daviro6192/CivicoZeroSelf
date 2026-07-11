'use client';

import { type ReactElement, useMemo } from 'react';
import { FileText, Download, Upload } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import { SearchBar } from '@/components/shared/search-bar';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AiAnalyzeDocumentTrigger } from '@/components/shared/ai-analyze-document-trigger';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { DocumentResponseDto } from '@civicozero/shared/dto/documents';
import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABELS } from '@civicozero/shared/types/enums';

interface DocFilters extends Record<string, string | undefined> {
  buildingId: string;
}

interface DocTabProps {
  buildingId: string;
  onNavigate: (path: string) => void;
  onDownload: (id: string, name: string) => void;
}

function groupByCategory(docs: DocumentResponseDto[]): Map<string, DocumentResponseDto[]> {
  const map = new Map<string, DocumentResponseDto[]>();
  for (const d of docs) {
    const list = map.get(d.category) ?? [];
    list.push(d);
    map.set(d.category, list);
  }
  return map;
}

function DocRow({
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
          <FileText className="h-4 w-4 text-primary" />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-medium">{doc.name}</p>
            {doc.condominoId && (
              <span
                title={`Documento personale di ${doc.condominoName ?? 'condomino'}`}
                className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5"
              >
                {doc.condominoName ? `Personale: ${doc.condominoName}` : 'Personale'}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{DOCUMENT_CATEGORY_LABELS[doc.category]}</p>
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

function DocsByCategory({
  docs,
  buildingId,
  onNavigate,
  onDownload,
}: {
  docs: DocumentResponseDto[];
  buildingId: string;
  onNavigate: (path: string) => void;
  onDownload: (id: string, name: string) => void;
}): ReactElement {
  const grouped = useMemo(() => groupByCategory(docs), [docs]);
  const categoriesWithDocs = DOCUMENT_CATEGORIES.filter((c) => grouped.has(c));
  return (
    <Accordion type="multiple" className="w-full">
      {categoriesWithDocs.map((category) => {
        const items = grouped.get(category) ?? [];
        return (
          <AccordionItem key={category} value={category}>
            <AccordionTrigger className="hover:no-underline">
              <div className="flex items-center gap-2">
                <span className="font-medium">{DOCUMENT_CATEGORY_LABELS[category]}</span>
                <span className="text-xs text-muted-foreground">({items.length})</span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2 pt-1">
                {items.map((doc) => (
                  <DocRow
                    key={doc.id}
                    doc={doc}
                    buildingId={buildingId}
                    onNavigate={onNavigate}
                    onDownload={onDownload}
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}

function DocTabHeader({
  buildingId,
  search,
  onSearch,
}: {
  buildingId: string;
  search: string;
  onSearch: (s: string) => void;
}): ReactElement {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchBar value={search} onChange={onSearch} placeholder="Cerca documento..." className="flex-1 min-w-0" />
      <div className="flex items-center gap-2 flex-shrink-0">
        <AiAnalyzeDocumentTrigger />
        <Link href={`/studio/documenti/upload?buildingId=${buildingId}`} className="flex-1 sm:flex-none">
          <Button className="w-full sm:w-auto">
            <Upload className="h-4 w-4 mr-2" />
            Nuovo documento
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function DocTab({ buildingId, onNavigate, onDownload }: DocTabProps): ReactElement {
  const {
    data: bDocs,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    search,
    setSearch,
    setPage,
  } = usePaginatedQuery<DocumentResponseDto, DocFilters>({
    endpoint: '/documents',
    initialFilters: { buildingId },
    errorMessage: 'Errore nel caricamento dei documenti',
  });

  return (
    <div className="space-y-4">
      <DocTabHeader buildingId={buildingId} search={search} onSearch={setSearch} />
      {bDocs.length === 0 ? (
        <EmptyState icon={FileText} title="Nessun documento" />
      ) : (
        <>
          <DocsByCategory docs={bDocs} buildingId={buildingId} onNavigate={onNavigate} onDownload={onDownload} />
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
