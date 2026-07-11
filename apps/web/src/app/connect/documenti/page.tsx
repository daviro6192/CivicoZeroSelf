'use client';

import { type ReactElement, useState } from 'react';
import { FileText, Download, FolderOpen, Search, Loader2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

import type { DocumentResponseDto } from '@civicozero/shared/dto/documents';
import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABELS } from '@civicozero/shared/types/enums';
import { apiDownload } from '@/lib/api-client';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { AiDisclaimer } from '@/components/shared/ai-disclaimer';
import { cn } from '@/lib/utils';
import { CATEGORY_ICONS, CATEGORY_COLORS, CATEGORY_LABELS, formatSize, formatDate } from './_helpers';

interface DocumentFilters extends Record<string, string | undefined> {
  category: string;
}

function DocumentRowActions({
  hasExpand,
  expanded,
  setExpanded,
  downloading,
  onDownload,
}: {
  hasExpand: boolean;
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  downloading: boolean;
  onDownload: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1 shrink-0">
      {hasExpand && (
        <button
          type="button"
          onClick={() => {
            setExpanded(!expanded);
          }}
          className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-muted/70"
          aria-label={expanded ? 'Comprimi' : 'Espandi'}
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      )}
      <button
        type="button"
        onClick={onDownload}
        disabled={downloading}
        className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-muted/70 disabled:opacity-50"
        aria-label="Scarica"
      >
        {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      </button>
    </div>
  );
}

function DocumentRowHeader({
  doc,
  expanded,
  setExpanded,
  downloading,
  onDownload,
}: {
  doc: DocumentResponseDto;
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  downloading: boolean;
  onDownload: () => void;
}): ReactElement {
  const Icon = CATEGORY_ICONS[doc.category] ?? FolderOpen;
  const color = CATEGORY_COLORS[doc.category] ?? 'bg-muted text-muted-foreground';
  const subtitle = doc.description ?? doc.notes;
  const hasExpand = Boolean(doc.description ?? doc.aiSummary);
  return (
    <div className="flex items-start gap-3">
      <div className={cn('shrink-0 h-10 w-10 rounded-xl flex items-center justify-center', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold line-clamp-1 flex-1">{doc.name}</p>
          {doc.condominoId && (
            <span
              title="Documento personale, indirizzato solo a te"
              className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 shrink-0"
            >
              Personale
            </span>
          )}
          {doc.aiSummary && <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />}
        </div>
        {subtitle && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{subtitle}</p>}
        <p className="text-xs text-muted-foreground mt-1">
          {CATEGORY_LABELS[doc.category]} · {formatDate(doc.createdAt)} · {formatSize(doc.size)}
        </p>
      </div>
      <DocumentRowActions
        hasExpand={hasExpand}
        expanded={expanded}
        setExpanded={setExpanded}
        downloading={downloading}
        onDownload={onDownload}
      />
    </div>
  );
}

function DocumentRowExpanded({ doc }: { doc: DocumentResponseDto }): ReactElement {
  return (
    <div className="mt-3 space-y-3">
      {doc.description && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Descrizione</p>
          <p className="text-sm whitespace-pre-line leading-relaxed">{doc.description}</p>
        </div>
      )}
      {doc.aiSummary && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary mb-1 flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> Riassunto AI
          </p>
          <AiDisclaimer />
          <p className="text-sm whitespace-pre-line leading-relaxed">{doc.aiSummary}</p>
        </div>
      )}
    </div>
  );
}

function DocumentRow({ doc }: { doc: DocumentResponseDto }): ReactElement {
  const [downloading, setDownloading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleDownload = async (): Promise<void> => {
    setDownloading(true);
    try {
      await apiDownload(`/documents/${doc.id}/download`, doc.name);
    } catch {
    } finally {
      setDownloading(false);
    }
  };

  const onDownload = (): void => {
    void handleDownload();
  };

  return (
    <div className="p-4">
      <DocumentRowHeader
        doc={doc}
        expanded={expanded}
        setExpanded={setExpanded}
        downloading={downloading}
        onDownload={onDownload}
      />
      {expanded && <DocumentRowExpanded doc={doc} />}
    </div>
  );
}

function DocumentList({ docs }: { docs: DocumentResponseDto[] }): ReactElement {
  return (
    <div className="rounded-2xl bg-card border shadow-sm overflow-hidden divide-y">
      {docs.map((d) => (
        <DocumentRow key={d.id} doc={d} />
      ))}
    </div>
  );
}

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'Tutte le categorie' },
  ...DOCUMENT_CATEGORIES.map((c) => ({ value: c, label: DOCUMENT_CATEGORY_LABELS[c] })),
];

function EmptyState(): ReactElement {
  return (
    <div className="text-center py-12">
      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
        <FileText className="h-7 w-7 text-primary/40" />
      </div>
      <p className="text-sm font-medium">Nessun documento</p>
      <p className="text-xs text-muted-foreground mt-1">Modifica i filtri o la ricerca</p>
    </div>
  );
}

function CategoryTabs({ current, onChange }: { current: string; onChange: (v: string) => void }): ReactElement {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {CATEGORY_OPTIONS.map((c) => (
        <button
          key={c.value}
          type="button"
          onClick={() => {
            onChange(c.value);
          }}
          className={cn(
            'px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap shrink-0',
            current === c.value
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-card text-muted-foreground border hover:bg-muted',
          )}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}

interface DocumentsBodyProps {
  loading: boolean;
  docs: DocumentResponseDto[];
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
  onPageChange: (p: number) => void;
}

function DocumentsBody(props: DocumentsBodyProps): ReactElement {
  if (props.loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (props.docs.length === 0) {
    return <EmptyState />;
  }
  return (
    <>
      <DocumentList docs={props.docs} />
      <PaginationControls
        page={props.page}
        totalPages={props.totalPages}
        total={props.total}
        limit={props.limit}
        hasNext={props.hasNext}
        hasPrev={props.hasPrev}
        onPageChange={props.onPageChange}
      />
    </>
  );
}

export default function DocumentiPage(): ReactElement {
  const q = usePaginatedQuery<DocumentResponseDto, DocumentFilters>({
    endpoint: '/documents',
    initialFilters: { category: 'all' },
    errorMessage: 'Errore nel caricamento dei documenti',
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Documenti</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {q.total} document{q.total === 1 ? 'o' : 'i'}
        </p>
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={q.search}
          onChange={(e) => {
            q.setSearch(e.target.value);
          }}
          placeholder="Cerca per nome o descrizione"
          className="w-full h-11 pl-10 pr-4 rounded-xl bg-card border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <CategoryTabs
        current={q.filters.category}
        onChange={(v) => {
          q.setFilter('category', v);
        }}
      />
      <DocumentsBody
        loading={q.loading}
        docs={q.data}
        page={q.page}
        totalPages={q.totalPages}
        total={q.total}
        limit={q.limit}
        hasNext={q.hasNext}
        hasPrev={q.hasPrev}
        onPageChange={q.setPage}
      />
    </div>
  );
}
