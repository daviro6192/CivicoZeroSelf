'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Download, Loader2, Trash2, MoreVertical } from 'lucide-react';
import { toast } from 'sonner';
import type { DocumentResponseDto } from '@civicozero/shared/dto/documents';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PageHeader } from '@/components/shared/page-header';
import { useContextBreadcrumbPrefix } from '@/hooks/use-context-breadcrumb';
import { api, apiDownload } from '@/lib/api-client';
import { DocumentAiSummaryCard } from './_ai-summary-card';
import { DocumentPreviewCard } from './_preview-card';
import { DocumentNotesCard } from './_notes-card';
import { ExtractEntityCard } from './_extract-entity-card';

function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${String(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function useDocumentDetail(docId: string): {
  doc: DocumentResponseDto | null;
  setDoc: (d: DocumentResponseDto) => void;
  loading: boolean;
  downloading: boolean;
  deleting: boolean;
  handleDownload: () => Promise<void>;
  handleDelete: () => Promise<void>;
} {
  const router = useRouter();
  const [doc, setDoc] = useState<DocumentResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const result = await api<DocumentResponseDto>(`/documents/${docId}`);
        if (!cancelled) {
          setDoc(result);
        }
      } catch {
        if (!cancelled) {
          router.push('/studio/documenti');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void load();
    return (): void => {
      cancelled = true;
    };
  }, [docId, router]);

  const handleDownload = useCallback(async () => {
    if (!doc) {
      return;
    }
    setDownloading(true);
    try {
      await apiDownload(`/documents/${doc.id}/download`, doc.name);
    } catch {
    } finally {
      setDownloading(false);
    }
  }, [doc]);

  const handleDelete = useCallback(async () => {
    if (!doc || !confirm('Eliminare questo documento?')) {
      return;
    }
    setDeleting(true);
    try {
      await api(`/documents/${doc.id}`, { method: 'DELETE' });
      toast.success('Documento eliminato');
      router.push('/studio/documenti');
    } catch {
    } finally {
      setDeleting(false);
    }
  }, [doc, router]);

  return { doc, setDoc, loading, downloading, deleting, handleDownload, handleDelete };
}

export default function DocumentDetailPage(): ReactElement {
  const params = useParams<{ docId: string }>();
  const { doc, setDoc, loading, downloading, deleting, handleDownload, handleDelete } = useDocumentDetail(params.docId);
  const ctxPrefix = useContextBreadcrumbPrefix();
  const setDocFromExternal = (d: DocumentResponseDto): void => {
    setDoc(d);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!doc) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">Documento non trovato</p>
      </div>
    );
  }
  return (
    <div>
      <PageHeader
        title={doc.name}
        breadcrumbs={
          ctxPrefix
            ? [...ctxPrefix, { label: doc.name }]
            : [{ label: 'Documenti', href: '/studio/documenti' }, { label: doc.name }]
        }
        actions={
          <DocumentActions
            downloading={downloading}
            deleting={deleting}
            onDownload={handleDownload}
            onDelete={handleDelete}
          />
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DocumentInfoCard doc={doc} />
        <DocumentNotesCard doc={doc} onUpdate={setDoc} />
      </div>
      <div className="mt-6">
        <DocumentPreviewCard id={doc.id} type={doc.type} />
      </div>
      <div className="mt-6">
        <DocumentAiSummaryCard doc={doc} onRefreshed={setDocFromExternal} />
      </div>
      {doc.buildingId && (
        <div className="mt-6">
          {/* entity extraction needs a building context, so it is hidden for studio-wide documents */}
          <ExtractEntityCard doc={doc} onRefreshed={setDocFromExternal} />
        </div>
      )}
    </div>
  );
}

function DocumentActions({
  downloading,
  deleting,
  onDownload,
  onDelete,
}: {
  downloading: boolean;
  deleting: boolean;
  onDownload: () => Promise<void>;
  onDelete: () => Promise<void>;
}): ReactElement {
  return (
    <>
      <div className="hidden sm:flex gap-2">
        <Button
          onClick={() => {
            void onDownload();
          }}
          disabled={downloading}
        >
          {downloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
          Scarica
        </Button>
        <Button
          variant="destructive"
          onClick={() => {
            void onDelete();
          }}
          disabled={deleting}
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Elimina
        </Button>
      </div>
      <div className="sm:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Azioni">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => {
                void onDownload();
              }}
              disabled={downloading}
            >
              <Download className="h-4 w-4 mr-2" />
              Scarica
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                void onDelete();
              }}
              disabled={deleting}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Elimina
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

function DocumentInfoCard({ doc }: { doc: DocumentResponseDto }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Informazioni</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <Field label="Categoria">
          <Badge variant="secondary">{doc.category}</Badge>
        </Field>
        <Field label="Tipo">
          <span className="text-muted-foreground">{doc.type}</span>
        </Field>
        <Field label="Dimensione">
          <span className="text-muted-foreground">{formatSize(doc.size)}</span>
        </Field>
        <Field label="Immobile">
          <span>{doc.buildingName}</span>
        </Field>
        <Field label="Caricato da">
          <span>{doc.uploadedByName}</span>
        </Field>
        <Field label="Data caricamento">
          <span className="text-muted-foreground">{new Date(doc.createdAt).toLocaleString('it-IT')}</span>
        </Field>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }): ReactElement {
  return (
    <div className="flex justify-between items-center gap-3">
      <span className="text-xs text-muted-foreground uppercase tracking-wide">{label}</span>
      <div>{children}</div>
    </div>
  );
}
