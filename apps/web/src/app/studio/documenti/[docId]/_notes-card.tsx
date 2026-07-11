'use client';

import { type ReactElement, useState } from 'react';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';
import type { DocumentResponseDto } from '@civicozero/shared/dto/documents';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api-client';

function NotesView({ doc }: { doc: DocumentResponseDto }): ReactElement {
  return (
    <>
      {doc.notes ? (
        <p className="text-muted-foreground whitespace-pre-wrap">{doc.notes}</p>
      ) : (
        <p className="text-muted-foreground italic flex items-center gap-2">
          <FileText className="h-4 w-4" />
          Nessuna nota
        </p>
      )}
      {doc.tags && doc.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-2">
          {doc.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      )}
    </>
  );
}

function NotesEditor({
  doc,
  onSave,
  onCancel,
}: {
  doc: DocumentResponseDto;
  onSave: (notes: string, tags: string[]) => Promise<void>;
  onCancel: () => void;
}): ReactElement {
  const [notes, setNotes] = useState(doc.notes ?? '');
  const [tagsInput, setTagsInput] = useState((doc.tags ?? []).join(', '));
  const [saving, setSaving] = useState(false);
  async function submit(): Promise<void> {
    setSaving(true);
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    await onSave(notes.trim(), tags);
    setSaving(false);
  }
  return (
    <div className="space-y-3">
      <textarea
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
        }}
        placeholder="Aggiungi note..."
        className="w-full min-h-20 rounded-md border border-input bg-transparent px-3 py-2 text-sm"
      />
      <input
        type="text"
        value={tagsInput}
        onChange={(e) => {
          setTagsInput(e.target.value);
        }}
        placeholder="Tag separati da virgola"
        className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => {
            void submit();
          }}
          disabled={saving}
        >
          Salva
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>
          Annulla
        </Button>
      </div>
    </div>
  );
}

export function DocumentNotesCard({
  doc,
  onUpdate,
}: {
  doc: DocumentResponseDto;
  onUpdate: (d: DocumentResponseDto) => void;
}): ReactElement {
  const [editing, setEditing] = useState(false);
  async function save(notes: string, tags: string[]): Promise<void> {
    try {
      const updated = await api<DocumentResponseDto>(`/documents/${doc.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ notes: notes || null, tags }),
      });
      onUpdate(updated);
      toast.success('Note salvate');
      setEditing(false);
    } catch {
      toast.error('Errore salvataggio note');
    }
  }
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Note e tag</CardTitle>
        {!editing && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing(true);
            }}
          >
            Modifica
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {editing ? (
          <NotesEditor
            doc={doc}
            onSave={save}
            onCancel={() => {
              setEditing(false);
            }}
          />
        ) : (
          <NotesView doc={doc} />
        )}
      </CardContent>
    </Card>
  );
}
