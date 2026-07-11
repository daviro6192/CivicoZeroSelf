'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import { ATTACHMENT_KIND_OPTIONS } from './attachment-options';

interface DocumentSummary {
  id: string;
  name: string;
  category: string;
  size: number;
}

interface Props {
  assemblyId: string;
  buildingId: string;
  defaultKind: string;
  attachedIds: string[];
  onDone: () => void;
}

interface RenderListParams {
  loading: boolean;
  docs: DocumentSummary[];
  submitting: string | null;
  attachedIds: string[];
  onAttach: (id: string) => void;
}

function renderList({ loading, docs, submitting, attachedIds, onAttach }: RenderListParams): ReactElement {
  if (loading) {
    return <p className="text-sm text-muted-foreground text-center py-6">Caricamento documenti...</p>;
  }
  if (docs.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">Nessun documento nel documentale del condominio</p>
    );
  }
  return (
    <ul className="max-h-72 overflow-auto space-y-2">
      {docs.map((d) => {
        const already = attachedIds.includes(d.id);
        return (
          <li key={d.id} className="flex items-center justify-between gap-3 py-2 px-3 rounded border hover:bg-muted/40">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-sm truncate">{d.name}</p>
                <p className="text-xs text-muted-foreground">
                  {d.category} - {Math.round(d.size / 1024)} KB
                </p>
              </div>
            </div>
            {already ? (
              <span className="text-xs text-muted-foreground shrink-0">Già allegato</span>
            ) : (
              <Button
                size="sm"
                disabled={submitting === d.id}
                onClick={() => {
                  onAttach(d.id);
                }}
              >
                Allega
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function AttachmentFromDocumentaleTab({
  assemblyId,
  buildingId,
  defaultKind,
  attachedIds,
  onDone,
}: Props): ReactElement {
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [kind, setKind] = useState(defaultKind);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDocs = async (): Promise<void> => {
      try {
        const res = await api<{ data: DocumentSummary[] }>(`/documents?buildingId=${buildingId}&limit=100`);
        setDocs(res.data);
      } catch {
        setDocs([]);
      } finally {
        setLoading(false);
      }
    };
    void fetchDocs();
  }, [buildingId]);

  const handleAttach = async (documentId: string): Promise<void> => {
    setSubmitting(documentId);
    try {
      await api(`/assemblies/${assemblyId}/attachments`, {
        method: 'POST',
        body: JSON.stringify({ documentId, kind }),
      });
      toast.success('Documento allegato');
      onDone();
    } catch (err) {
      const msg = (err as { message?: string }).message ?? 'Errore';
      toast.error(msg.includes('ALREADY_ATTACHED') ? 'Documento già allegato' : "Errore durante l'allegato");
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="space-y-4">
      <ComboSelect
        label="Tipologia allegato"
        value={kind}
        onChange={(v) => {
          setKind(v);
        }}
        options={ATTACHMENT_KIND_OPTIONS}
        placeholder="Tipologia"
      />
      {renderList({
        loading,
        docs,
        submitting,
        attachedIds,
        onAttach: (id) => {
          void handleAttach(id);
        },
      })}
    </div>
  );
}
