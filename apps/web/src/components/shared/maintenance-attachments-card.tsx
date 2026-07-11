'use client';

import { type ReactElement, useCallback, useEffect, useRef, useState } from 'react';
import { Paperclip, Download, Trash2, Loader2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { AttachmentPreviewDialog, isPreviewable } from '@/components/shared/attachment-preview-dialog';
import { MAINTENANCE_ATTACHMENT_TYPES, type MaintenanceAttachmentType } from '@civicozero/shared/types/enums';
import type { MaintenanceAttachmentResponseDto } from '@civicozero/shared/dto/maintenance/attachments';
import { api, apiDownload, getAccessToken } from '@/lib/api-client';

const TYPE_LABELS: Record<MaintenanceAttachmentType, string> = {
  preventivo: 'Preventivo',
  rapporto: 'Rapporto',
  foto: 'Foto',
  certificato: 'Certificato',
  fattura: 'Fattura',
  ricevuta: 'Ricevuta',
  altro: 'Altro',
};

interface Props {
  maintenanceId: string;
  buildingId: string;
  canEdit?: boolean;
}

function AttachmentRow({
  a,
  canEdit,
  onPreview,
  onDownload,
  onDelete,
}: {
  a: MaintenanceAttachmentResponseDto;
  canEdit: boolean;
  onPreview: () => void;
  onDownload: () => void;
  onDelete: () => void;
}): ReactElement {
  const previewable = isPreviewable(a.documentMime);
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
          <p className="text-sm font-medium truncate">{a.documentName}</p>
          <p className="text-xs text-muted-foreground">
            {TYPE_LABELS[a.type]} - {(a.documentSize / 1024).toFixed(0)} KB
          </p>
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
        {canEdit && (
          <Button variant="ghost" size="sm" onClick={onDelete} aria-label="Elimina">
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        )}
      </div>
    </div>
  );
}

function UploadForm({ maintenanceId, onUploaded }: { maintenanceId: string; onUploaded: () => void }): ReactElement {
  const [type, setType] = useState<MaintenanceAttachmentType>('altro');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File): Promise<void> {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', file.name);
      formData.append('category', 'altro');
      formData.append('type', type);
      const res = await fetch(`/api/v1/maintenances/${maintenanceId}/attachments/upload`, {
        method: 'POST',
        body: formData,
        headers: { Authorization: `Bearer ${getAccessToken() ?? ''}` },
      });
      if (!res.ok) {
        throw new Error('upload failed');
      }
      toast.success('Allegato caricato');
      onUploaded();
    } catch {
      toast.error("Errore nel caricamento dell'allegato");
    } finally {
      setUploading(false);
      if (fileRef.current) {
        fileRef.current.value = '';
      }
    }
  }

  return (
    <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t">
      <ComboSelect
        value={type}
        onChange={(v) => {
          setType(v as MaintenanceAttachmentType);
        }}
        options={MAINTENANCE_ATTACHMENT_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] }))}
        className="sm:w-40 shrink-0"
      />
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void handleFile(file);
          }
        }}
        className="block flex-1 text-sm text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 disabled:opacity-50"
      />
      {uploading && <Loader2 className="h-4 w-4 animate-spin self-center" />}
    </div>
  );
}

function AttachmentsBody({
  loading,
  items,
  canEdit,
  onPreview,
  onDownload,
  onDelete,
}: {
  loading: boolean;
  items: MaintenanceAttachmentResponseDto[];
  canEdit: boolean;
  onPreview: (a: MaintenanceAttachmentResponseDto) => void;
  onDownload: (a: MaintenanceAttachmentResponseDto) => void;
  onDelete: (id: string) => void;
}): ReactElement {
  if (loading) {
    return <p className="text-sm text-muted-foreground text-center py-3">Caricamento...</p>;
  }
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-3">Nessun allegato</p>;
  }
  return (
    <>
      {items.map((a) => (
        <AttachmentRow
          key={a.id}
          a={a}
          canEdit={canEdit}
          onPreview={() => {
            onPreview(a);
          }}
          onDownload={() => {
            onDownload(a);
          }}
          onDelete={() => {
            onDelete(a.id);
          }}
        />
      ))}
    </>
  );
}

export function MaintenanceAttachmentsCard({ maintenanceId, canEdit = false }: Props): ReactElement {
  const [items, setItems] = useState<MaintenanceAttachmentResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState<MaintenanceAttachmentResponseDto | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api<MaintenanceAttachmentResponseDto[]>(`/maintenances/${maintenanceId}/attachments`);
      setItems(res);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [maintenanceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete(id: string): Promise<void> {
    if (!confirm('Eliminare questo allegato?')) {
      return;
    }
    try {
      await api(`/maintenances/${maintenanceId}/attachments/${id}`, { method: 'DELETE' });
      toast.success('Allegato eliminato');
      await load();
    } catch {
      toast.error("Errore nell'eliminazione");
    }
  }

  function handleDownload(a: MaintenanceAttachmentResponseDto): void {
    void apiDownload(`/documents/${a.documentId}/download`, a.documentName).catch(() => {});
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Paperclip className="h-5 w-5" />
          Allegati ({items.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <AttachmentsBody
          loading={loading}
          items={items}
          canEdit={canEdit}
          onPreview={setPreviewItem}
          onDownload={handleDownload}
          onDelete={(id) => void handleDelete(id)}
        />
        {canEdit && <UploadForm maintenanceId={maintenanceId} onUploaded={() => void load()} />}
      </CardContent>
      <AttachmentPreviewDialog
        attachment={previewItem}
        onClose={() => {
          setPreviewItem(null);
        }}
      />
    </Card>
  );
}
