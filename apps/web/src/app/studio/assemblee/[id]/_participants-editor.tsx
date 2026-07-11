'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Users, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { api, ApiClientError } from '@/lib/api-client';
import { errorToMessage } from '@/lib/error-messages';

interface Participant {
  condominoId: string;
  condominoName: string;
  millesimi: number;
}

interface CondominoOption {
  id: string;
  firstName: string;
  lastName: string;
}

interface CondominiResponse {
  data: CondominoOption[];
}

function useCondominiOptions(buildingId: string): CondominoOption[] {
  const [opts, setOpts] = useState<CondominoOption[]>([]);
  useEffect(() => {
    if (!buildingId) {
      return;
    }
    api<CondominiResponse>(`/condomini?buildingId=${buildingId}&limit=200`)
      .then((r) => {
        setOpts(r.data);
      })
      .catch(() => {});
  }, [buildingId]);
  return opts;
}

function AddParticipantRow({
  options,
  onAdd,
  saving,
}: {
  options: { value: string; label: string }[];
  onAdd: (condominoId: string) => Promise<void>;
  saving: boolean;
}): ReactElement {
  const [pendingId, setPendingId] = useState('');
  return (
    <div className="space-y-2 pt-3 border-t mt-3">
      <ComboSelect
        label="Aggiungi partecipante"
        value={pendingId}
        onChange={setPendingId}
        options={options}
        searchable
        placeholder="Seleziona condomino"
      />
      <Button
        size="sm"
        disabled={!pendingId || saving}
        onClick={() => {
          void onAdd(pendingId).then(() => {
            setPendingId('');
          });
        }}
      >
        <Plus className="h-4 w-4 mr-2" />
        Aggiungi
      </Button>
    </div>
  );
}

function ParticipantRow({
  p,
  canEdit,
  saving,
  onRemove,
}: {
  p: Participant;
  canEdit: boolean;
  saving: boolean;
  onRemove: (condominoId: string) => void;
}): ReactElement {
  const coOwner = p.millesimi === 0;
  return (
    <div className="flex items-center justify-between py-2 border-b last:border-0">
      <span className={coOwner ? 'text-sm text-muted-foreground pl-3' : 'text-sm'}>{p.condominoName}</span>
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono text-muted-foreground">
          {coOwner ? '—' : `${String(p.millesimi)} mill.`}
        </span>
        {canEdit && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-destructive"
            disabled={saving}
            onClick={() => {
              onRemove(p.condominoId);
            }}
            aria-label={`Rimuovi ${p.condominoName}`}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

function useParticipantsActions(
  assemblyId: string,
  onReload?: () => void,
): {
  saving: boolean;
  add: (condominoId: string) => Promise<void>;
  remove: (condominoId: string) => Promise<void>;
} {
  const [saving, setSaving] = useState(false);

  const add = useCallback(
    async (condominoId: string): Promise<void> => {
      setSaving(true);
      try {
        await api(`/assemblies/${assemblyId}/participants`, {
          method: 'POST',
          body: JSON.stringify({ condominoId }),
        });
        toast.success('Partecipante aggiunto');
        onReload?.();
      } catch (err) {
        if (!(err instanceof ApiClientError)) {
          toast.error(errorToMessage(err, "Errore nell'aggiunta del partecipante"));
        }
      } finally {
        setSaving(false);
      }
    },
    [assemblyId, onReload],
  );

  const remove = useCallback(
    async (condominoId: string): Promise<void> => {
      if (!confirm("Rimuovere il partecipante dall'assemblea?")) {
        return;
      }
      setSaving(true);
      try {
        await api(`/assemblies/${assemblyId}/participants/${condominoId}`, { method: 'DELETE' });
        toast.success('Partecipante rimosso');
        onReload?.();
      } catch (err) {
        if (!(err instanceof ApiClientError)) {
          toast.error(errorToMessage(err, 'Errore nella rimozione del partecipante'));
        }
      } finally {
        setSaving(false);
      }
    },
    [assemblyId, onReload],
  );

  return { saving, add, remove };
}

export function ParticipantsEditor({
  assemblyId,
  buildingId,
  participants,
  canEdit,
  onReload,
}: {
  assemblyId: string;
  buildingId: string;
  participants: Participant[];
  canEdit: boolean;
  onReload?: () => void;
}): ReactElement {
  const condomini = useCondominiOptions(buildingId);
  const { saving, add, remove } = useParticipantsActions(assemblyId, onReload);

  const assignedIds = new Set(participants.map((p) => p.condominoId));
  const availableOptions = condomini
    .filter((c) => !assignedIds.has(c.id))
    .map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Partecipanti ({participants.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {participants.map((p) => (
            <ParticipantRow
              key={p.condominoId}
              p={p}
              canEdit={canEdit}
              saving={saving}
              onRemove={(id) => {
                void remove(id);
              }}
            />
          ))}
        </div>
        {participants.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">Nessun partecipante</p>
        )}
        {canEdit && availableOptions.length > 0 && (
          <AddParticipantRow options={availableOptions} onAdd={add} saving={saving} />
        )}
      </CardContent>
    </Card>
  );
}
