'use client';

import { type ReactElement, useState } from 'react';
import { FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiClientError } from '@/lib/api-client';
import { errorToMessage } from '@/lib/error-messages';

interface AgendaItem {
  id: string;
  title: string;
  description?: string;
  order: number;
}

interface AgendaEditorProps {
  assemblyId: string;
  items: AgendaItem[] | undefined;
  onReload?: () => void;
}

function ItemEditForm({
  item,
  onSave,
  onCancel,
}: {
  item: AgendaItem;
  onSave: (title: string, description: string) => void;
  onCancel: () => void;
}): ReactElement {
  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description ?? '');
  return (
    <div className="flex-1 min-w-0 space-y-2">
      <Input
        value={title}
        maxLength={300}
        onChange={(e) => {
          setTitle(e.target.value);
        }}
      />
      <Textarea
        value={description}
        maxLength={2000}
        placeholder="Descrizione (opzionale)"
        className="min-h-[60px]"
        onChange={(e) => {
          setDescription(e.target.value);
        }}
      />
      <div className="flex gap-2 justify-end">
        <Button size="sm" variant="outline" onClick={onCancel}>
          Annulla
        </Button>
        <Button
          size="sm"
          disabled={title.trim().length < 3}
          onClick={() => {
            onSave(title.trim(), description.trim());
          }}
        >
          Salva
        </Button>
      </div>
    </div>
  );
}

function ItemRow({
  item,
  editing,
  onStartEdit,
  onSave,
  onCancelEdit,
  onDelete,
}: {
  item: AgendaItem;
  editing: boolean;
  onStartEdit: () => void;
  onSave: (title: string, description: string) => void;
  onCancelEdit: () => void;
  onDelete: () => void;
}): ReactElement {
  return (
    <div className="flex items-start gap-3 py-2 border-b last:border-0">
      <span className="text-xs font-mono text-muted-foreground w-6 shrink-0 mt-0.5">{item.order}.</span>
      {editing ? (
        <ItemEditForm item={item} onSave={onSave} onCancel={onCancelEdit} />
      ) : (
        <>
          <div className="flex-1 min-w-0">
            <p className="text-sm break-words">{item.title}</p>
            {item.description && <p className="text-xs text-muted-foreground break-words mt-0.5">{item.description}</p>}
          </div>
          <Button size="icon" variant="ghost" aria-label="Modifica" onClick={onStartEdit}>
            <Pencil className="h-4 w-4 text-muted-foreground" />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Elimina" onClick={onDelete}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </>
      )}
    </div>
  );
}

function useAgendaActions(
  assemblyId: string,
  nextOrder: number,
  onReload: (() => void) | undefined,
  reset: () => void,
): {
  add: (title: string) => Promise<void>;
  saveEdit: (itemId: string, title: string, description: string) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
} {
  const add = async (title: string): Promise<void> => {
    try {
      await api(`/assemblies/${assemblyId}/agenda-items`, {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), order: nextOrder }),
      });
      reset();
      onReload?.();
    } catch (err) {
      if (!(err instanceof ApiClientError)) {
        toast.error(errorToMessage(err, 'Errore durante l’aggiunta'));
      }
    }
  };
  const saveEdit = async (itemId: string, title: string, description: string): Promise<void> => {
    try {
      await api(`/assemblies/${assemblyId}/agenda-items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, description: description || null }),
      });
      onReload?.();
    } catch (err) {
      if (!(err instanceof ApiClientError)) {
        toast.error(errorToMessage(err, 'Errore durante il salvataggio'));
      }
    }
  };
  const remove = async (itemId: string): Promise<void> => {
    if (!confirm('Eliminare questo punto?')) {
      return;
    }
    try {
      await api(`/assemblies/${assemblyId}/agenda-items/${itemId}`, { method: 'DELETE' });
      onReload?.();
    } catch (err) {
      if (!(err instanceof ApiClientError)) {
        toast.error(errorToMessage(err, "Errore durante l'eliminazione"));
      }
    }
  };
  return { add, saveEdit, remove };
}

export function AddItemRow({ onAdd }: { onAdd: (title: string) => Promise<void> }): ReactElement {
  const [newTitle, setNewTitle] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <Input
        placeholder="Nuovo punto (min 3, max 300)"
        value={newTitle}
        maxLength={300}
        onChange={(e) => {
          setNewTitle(e.target.value);
        }}
      />
      <Button
        onClick={() => {
          setBusy(true);
          void onAdd(newTitle).finally(() => {
            setNewTitle('');
            setBusy(false);
          });
        }}
        disabled={busy || newTitle.trim().length < 3}
        className="w-full sm:w-auto"
      >
        <Plus className="h-4 w-4 mr-2" />
        Aggiungi
      </Button>
    </div>
  );
}

export function AgendaEditor({ assemblyId, items, onReload }: AgendaEditorProps): ReactElement {
  const sorted = [...(items ?? [])].sort((a, b) => a.order - b.order);
  const nextOrder = sorted.reduce((max, item) => Math.max(max, item.order), 0) + 1;
  const [editingId, setEditingId] = useState<string | null>(null);
  const actions = useAgendaActions(assemblyId, nextOrder, onReload, () => {
    setEditingId(null);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Ordine del Giorno
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nessun punto in agenda</p>
        ) : (
          <div className="space-y-2 mb-4">
            {sorted.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                editing={editingId === item.id}
                onStartEdit={() => {
                  setEditingId(item.id);
                }}
                onSave={(title, description) => {
                  void actions.saveEdit(item.id, title, description).then(() => {
                    setEditingId(null);
                  });
                }}
                onCancelEdit={() => {
                  setEditingId(null);
                }}
                onDelete={() => {
                  void actions.remove(item.id);
                }}
              />
            ))}
          </div>
        )}
        <AddItemRow onAdd={actions.add} />
      </CardContent>
    </Card>
  );
}
