'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Paperclip, Download, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AttachmentPreviewDialog, isPreviewable } from '@/components/shared/attachment-preview-dialog';
import { api, apiDownload } from '@/lib/api-client';

interface DocumentMetadata {
  id: string;
  name: string;
  mimeType: string;
  size: number;
}

interface Props {
  attachmentIds: string[];
}

function AttachmentRow({
  doc,
  onPreview,
  onDownload,
}: {
  doc: DocumentMetadata;
  onPreview: () => void;
  onDownload: () => void;
}): ReactElement {
  const previewable = isPreviewable(doc.mimeType);
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-background">
      <button
        type="button"
        onClick={previewable ? onPreview : onDownload}
        className="flex items-center gap-3 min-w-0 flex-1 text-left hover:opacity-80 transition-opacity"
        aria-label={previewable ? 'Anteprima' : 'Scarica'}
      >
        <Paperclip className="h-4 w-4 text-muted-foreground shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{doc.name}</p>
          <p className="text-xs text-muted-foreground">{(doc.size / 1024).toFixed(0)} KB</p>
        </div>
      </button>
      <div className="flex gap-1 shrink-0">
        {previewable && (
          <Button variant="ghost" size="sm" onClick={onPreview} aria-label="Anteprima">
            <Eye className="h-4 w-4" />
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onDownload} aria-label="Scarica">
          <Download className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function CommunicationAttachmentsCard({ attachmentIds }: Props): ReactElement | null {
  const [docs, setDocs] = useState<DocumentMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState<DocumentMetadata | null>(null);

  useEffect(() => {
    if (attachmentIds.length === 0) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    void Promise.all(attachmentIds.map((id) => api<DocumentMetadata>(`/documents/${id}`).catch(() => null)))
      .then((results) => {
        if (cancelled) {
          return;
        }
        setDocs(results.filter((r): r is DocumentMetadata => r !== null));
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return (): void => {
      cancelled = true;
    };
  }, [attachmentIds]);

  if (loading || docs.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Paperclip className="h-4 w-4" />
          Allegati ({docs.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {docs.map((doc) => (
          <AttachmentRow
            key={doc.id}
            doc={doc}
            onPreview={() => {
              setPreviewItem(doc);
            }}
            onDownload={() => {
              void apiDownload(`/documents/${doc.id}/download`, doc.name).catch(() => {});
            }}
          />
        ))}
      </CardContent>
      <AttachmentPreviewDialog
        attachment={
          previewItem
            ? { documentId: previewItem.id, documentName: previewItem.name, documentMime: previewItem.mimeType }
            : null
        }
        onClose={() => {
          setPreviewItem(null);
        }}
      />
    </Card>
  );
}
