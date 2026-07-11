'use client';

import { type ReactElement, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ComboSelect } from '@/components/ui/combo-select';
import { TextField } from '@/components/ui/text-field';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/components/ui/form-field';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';

export interface EditableResolution {
  id: string;
  title: string;
  majorityType: string;
  votesFor: number;
  votesAgainst: number;
  approved: boolean;
  description?: string;
}

const MAJORITY_OPTIONS = [
  { value: 'ordinaria', label: 'Ordinaria' },
  { value: 'qualificata', label: 'Qualificata' },
  { value: 'speciale', label: 'Speciale' },
  { value: 'unanime', label: 'Unanime' },
];

function ResolutionEditForm({
  res,
  onSave,
  onCancel,
}: {
  res: EditableResolution;
  onSave: (payload: Record<string, unknown>) => void;
  onCancel: () => void;
}): ReactElement {
  const [title, setTitle] = useState(res.title);
  const [majority, setMajority] = useState(res.majorityType);
  const [votesFor, setVotesFor] = useState(String(res.votesFor));
  const [votesAgainst, setVotesAgainst] = useState(String(res.votesAgainst));
  const [description, setDescription] = useState(res.description ?? '');
  return (
    <div className="space-y-3 p-4 bg-muted/50 rounded-xl">
      <TextField
        label="Titolo"
        type="text"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
        }}
      />
      <FormField label="Tipo maggioranza">
        <ComboSelect value={majority} onChange={setMajority} options={MAJORITY_OPTIONS} />
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label="Millesimi a favore"
          type="number"
          value={votesFor}
          onChange={(e) => {
            setVotesFor(e.target.value);
          }}
        />
        <TextField
          label="Millesimi contrari"
          type="number"
          value={votesAgainst}
          onChange={(e) => {
            setVotesAgainst(e.target.value);
          }}
        />
      </div>
      <FormField label="Note (mostrate nel verbale)">
        <Textarea
          value={description}
          maxLength={2000}
          placeholder="Note o motivazioni della delibera"
          onChange={(e) => {
            setDescription(e.target.value);
          }}
        />
      </FormField>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={onCancel}>
          Annulla
        </Button>
        <Button
          size="sm"
          disabled={title.trim().length < 5}
          onClick={() => {
            onSave({
              title: title.trim(),
              majorityType: majority,
              votesFor: Number(votesFor),
              votesAgainst: Number(votesAgainst),
              description: description.trim() || null,
            });
          }}
        >
          Salva
        </Button>
      </div>
    </div>
  );
}

function ResolutionRow({
  res,
  onEdit,
  onDelete,
}: {
  res: EditableResolution;
  onEdit: () => void;
  onDelete: () => void;
}): ReactElement {
  return (
    <div className="flex items-start justify-between p-4 bg-muted/50 rounded-xl">
      <div className="min-w-0">
        <p className="text-sm font-medium break-words">{res.title}</p>
        <p className="text-xs text-muted-foreground mt-1">
          A favore: {res.votesFor} - Contrari: {res.votesAgainst}
        </p>
        {res.description && <p className="text-xs text-muted-foreground mt-1 break-words">{res.description}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge
          className={
            res.approved
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }
          variant="outline"
        >
          {res.approved ? 'Approvata' : 'Respinta'}
        </Badge>
        <Button size="icon" variant="ghost" aria-label="Modifica" onClick={onEdit}>
          <Pencil className="h-4 w-4 text-muted-foreground" />
        </Button>
        <Button size="icon" variant="ghost" aria-label="Elimina" onClick={onDelete}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>
  );
}

export function EditableResolutionsList({
  assemblyId,
  resolutions,
  onReload,
}: {
  assemblyId: string;
  resolutions: EditableResolution[];
  onReload: () => void;
}): ReactElement {
  const [editingId, setEditingId] = useState<string | null>(null);

  if (resolutions.length === 0) {
    return <></>;
  }

  const handleSave = (id: string, payload: Record<string, unknown>): void => {
    void api(`/assemblies/${assemblyId}/resolutions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
      .then(() => {
        toast.success('Delibera aggiornata');
        setEditingId(null);
        onReload();
      })
      .catch(() => {});
  };

  const handleDelete = (id: string): void => {
    if (!confirm('Eliminare questa delibera?')) {
      return;
    }
    void api(`/assemblies/${assemblyId}/resolutions/${id}`, { method: 'DELETE' })
      .then(() => {
        toast.success('Delibera eliminata');
        onReload();
      })
      .catch(() => {});
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Delibere registrate</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {resolutions.map((res) =>
          editingId === res.id ? (
            <ResolutionEditForm
              key={res.id}
              res={res}
              onSave={(payload) => {
                handleSave(res.id, payload);
              }}
              onCancel={() => {
                setEditingId(null);
              }}
            />
          ) : (
            <ResolutionRow
              key={res.id}
              res={res}
              onEdit={() => {
                setEditingId(res.id);
              }}
              onDelete={() => {
                handleDelete(res.id);
              }}
            />
          ),
        )}
      </CardContent>
    </Card>
  );
}
