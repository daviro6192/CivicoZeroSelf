'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Plus, FileText, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api-client';
import { AttachmentFromDocumentaleTab } from './attachment-from-documentale-tab';
import { AttachmentUploadTab } from './attachment-upload-tab';

interface AttachmentDto {
  id: string;
  documentId: string;
  documentName: string;
  documentSize: number;
  kind: string;
}

interface Props {
  assemblyId: string;
  buildingId: string;
  defaultKind?: string;
  canEdit?: boolean;
}

function AttachmentsList({
  loading,
  items,
  canEdit,
  onRemove,
}: {
  loading: boolean;
  items: AttachmentDto[];
  canEdit: boolean;
  onRemove: (id: string) => void;
}): ReactElement {
  if (loading) {
    return <p className="text-sm text-muted-foreground py-4 text-center">Caricamento...</p>;
  }
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground py-4 text-center">Nessun documento allegato</p>;
  }
  return (
    <ul className="space-y-2">
      {items.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="text-sm truncate">{a.documentName}</span>
            <Badge variant="secondary" className="shrink-0 text-xs">
              {a.kind}
            </Badge>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-muted-foreground">{Math.round(a.documentSize / 1024)} KB</span>
            {canEdit && (
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  onRemove(a.id);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function PickerDialog({
  open,
  onOpenChange,
  assemblyId,
  buildingId,
  defaultKind,
  attachedIds,
  onAttached,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  assemblyId: string;
  buildingId: string;
  defaultKind: string;
  attachedIds: string[];
  onAttached: () => void;
}): ReactElement {
  const handleDone = (): void => {
    onAttached();
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Aggiungi documento all&apos;assemblea</DialogTitle>
          <DialogDescription>Scegli un documento del condominio o caricane uno nuovo.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="documentale" className="mt-2">
          <TabsList>
            <TabsTrigger value="documentale">Dal documentale</TabsTrigger>
            <TabsTrigger value="upload">Carica file</TabsTrigger>
          </TabsList>
          <TabsContent value="documentale" className="mt-4">
            <AttachmentFromDocumentaleTab
              assemblyId={assemblyId}
              buildingId={buildingId}
              defaultKind={defaultKind}
              attachedIds={attachedIds}
              onDone={handleDone}
            />
          </TabsContent>
          <TabsContent value="upload" className="mt-4">
            <AttachmentUploadTab assemblyId={assemblyId} defaultKind={defaultKind} onDone={handleDone} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export function AttachmentsPicker({
  assemblyId,
  buildingId,
  defaultKind = 'altro',
  canEdit = true,
}: Props): ReactElement {
  const [items, setItems] = useState<AttachmentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await api<AttachmentDto[]>(`/assemblies/${assemblyId}/attachments`));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [assemblyId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRemove = async (id: string): Promise<void> => {
    try {
      await api(`/assemblies/${assemblyId}/attachments/${id}`, { method: 'DELETE' });
      toast.success('Allegato rimosso');
      await load();
    } catch {
      toast.error('Errore durante la rimozione');
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2 min-w-0">
          <FileText className="h-5 w-5 shrink-0" />
          <span className="break-words">Documenti dell&apos;assemblea ({items.length})</span>
        </CardTitle>
        {canEdit && (
          <Button
            size="sm"
            variant="outline"
            className="shrink-0"
            onClick={() => {
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1" />
            Aggiungi
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <AttachmentsList
          loading={loading}
          items={items}
          canEdit={canEdit}
          onRemove={(id) => {
            void handleRemove(id);
          }}
        />
      </CardContent>

      <PickerDialog
        open={open}
        onOpenChange={setOpen}
        assemblyId={assemblyId}
        buildingId={buildingId}
        defaultKind={defaultKind}
        attachedIds={items.map((a) => a.documentId)}
        onAttached={() => {
          void load();
        }}
      />
    </Card>
  );
}
