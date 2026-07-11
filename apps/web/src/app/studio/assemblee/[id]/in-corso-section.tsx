'use client';

import { type ReactElement, useState } from 'react';
import { Check, CheckCircle, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { QuorumMeter } from '@/components/shared/quorum-meter';
import { DelegationSelect } from '@/components/assemblies/delegation-select';
import { PresidencySelect } from '@/components/assemblies/presidency-select';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';

import { ResolutionForm } from './_resolution-form';
import { EditableResolutionsList, type EditableResolution } from './_resolutions-list';
import { AgendaDiscussion, type DiscussionAgendaItem } from './_agenda-discussion';
import { AddItemRow } from './_agenda-editor';

interface Participant {
  id: string;
  condominoId: string;
  condominoName: string;
  millesimi: number;
  present: boolean;
  delegation?: string;
}

interface AssemblyData {
  id: string;
  presentMillesimi: number;
  quorumRequired: number;
  totalMillesimi: number;
  presidentId?: string;
  secretaryId?: string;
  participants?: Participant[];
  resolutions?: EditableResolution[];
  agendaItems?: DiscussionAgendaItem[];
}

function PresenceRow({
  p,
  others,
  onToggle,
  onDelegate,
}: {
  p: Participant;
  others: Participant[];
  onToggle: (participantId: string, present: boolean) => void;
  onDelegate: (participantId: string, condominoId: string | null) => void;
}): ReactElement {
  const coOwner = p.millesimi === 0;
  return (
    <div className={`p-3 rounded-lg border ${coOwner ? 'bg-muted/20' : ''}`}>
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
          <Checkbox
            checked={p.present}
            onCheckedChange={() => {
              onToggle(p.id, !p.present);
            }}
          />
          <div className="text-left min-w-0">
            <p className={coOwner ? 'text-sm text-muted-foreground' : 'text-sm font-medium'}>{p.condominoName}</p>
            <p className="text-xs text-muted-foreground font-mono">{coOwner ? '—' : `${String(p.millesimi)} mill.`}</p>
          </div>
        </label>
        {p.present ? (
          <Badge className="bg-emerald-50 text-emerald-700" variant="outline">
            <Check className="h-3 w-3 mr-1" />
            Presente
          </Badge>
        ) : (
          <Badge variant="outline">Assente</Badge>
        )}
      </div>
      {!p.present && (
        <div className="mt-2 pl-7">
          <DelegationSelect
            value={p.delegation ?? null}
            others={others}
            onChange={(condominoId) => {
              onDelegate(p.id, condominoId);
            }}
          />
        </div>
      )}
    </div>
  );
}

function PresenceList({
  participants,
  onToggle,
  onDelegate,
}: {
  participants: Participant[];
  onToggle: (participantId: string, present: boolean) => void;
  onDelegate: (participantId: string, condominoId: string | null) => void;
}): ReactElement {
  const [open, setOpen] = useState(true);
  return (
    <Card>
      <CardHeader>
        <button
          type="button"
          className="w-full flex items-center justify-between"
          onClick={() => {
            setOpen((o) => !o);
          }}
        >
          <CardTitle>Presenze</CardTitle>
          {open ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
      </CardHeader>
      {open && (
        <CardContent className="space-y-2">
          {participants.map((p) => (
            <PresenceRow
              key={p.id}
              p={p}
              others={participants.filter((o) => o.condominoId !== p.condominoId)}
              onToggle={onToggle}
              onDelegate={onDelegate}
            />
          ))}
        </CardContent>
      )}
    </Card>
  );
}

function PresidencyCard({
  assemblyId,
  participants,
  presidentId,
  secretaryId,
  onReload,
}: {
  assemblyId: string;
  participants: Participant[];
  presidentId: string | null;
  secretaryId: string | null;
  onReload: () => void;
}): ReactElement {
  const people = participants.map((p) => ({ condominoId: p.condominoId, condominoName: p.condominoName }));
  const save = (payload: { presidentId?: string | null; secretaryId?: string | null }): void => {
    void api(`/assemblies/${assemblyId}/presidency`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
      .then(onReload)
      .catch(() => {});
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Presidente e Segretario</CardTitle>
      </CardHeader>
      <CardContent>
        <PresidencySelect
          people={people}
          presidentId={presidentId}
          secretaryId={secretaryId}
          onPresident={(id) => {
            save({ presidentId: id });
          }}
          onSecretary={(id) => {
            save({ secretaryId: id });
          }}
        />
      </CardContent>
    </Card>
  );
}

function useAssemblyActions(
  assemblyId: string,
  onReload: () => void,
): {
  toggle: (participantId: string, present: boolean) => void;
  delegate: (participantId: string, condominoId: string | null) => void;
  complete: () => void;
} {
  const toggle = (participantId: string, present: boolean): void => {
    void api(`/assemblies/${assemblyId}/participants/${participantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ present }),
    })
      .then(onReload)
      .catch(() => {});
  };
  const delegate = (participantId: string, condominoId: string | null): void => {
    void api(`/assemblies/${assemblyId}/participants/${participantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ delegateTo: condominoId }),
    })
      .then(onReload)
      .catch(() => {});
  };
  const complete = (): void => {
    void api(`/assemblies/${assemblyId}/complete`, { method: 'POST' })
      .then(() => {
        toast.success('Assemblea conclusa');
        onReload();
      })
      .catch(() => {});
  };
  return { toggle, delegate, complete };
}

function AddSessionPointCard({
  assemblyId,
  items,
  onReload,
}: {
  assemblyId: string;
  items: DiscussionAgendaItem[];
  onReload: () => void;
}): ReactElement {
  const nextOrder = items.reduce((max, it) => Math.max(max, it.order), 0) + 1;
  const add = async (title: string): Promise<void> => {
    try {
      await api(`/assemblies/${assemblyId}/agenda-items`, {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), order: nextOrder }),
      });
      toast.success('Punto aggiunto');
      onReload();
    } catch {}
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Aggiungi punto emerso in seduta
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          I punti aggiunti ora non erano nella convocazione: verranno verbalizzati ma su di essi non si puo&apos;
          deliberare validamente (art. 66 c.c.).
        </p>
        <AddItemRow onAdd={add} />
      </CardContent>
    </Card>
  );
}

export function InCorsoSection({ assembly, onReload }: { assembly: AssemblyData; onReload: () => void }): ReactElement {
  const { toggle, delegate, complete } = useAssemblyActions(assembly.id, onReload);
  const participants = assembly.participants ?? [];
  // comproprietari (millesimi 0) are not listed in the roll call
  const presenceParticipants = participants.filter((p) => p.millesimi > 0);
  const [hasUnsavedNotes, setHasUnsavedNotes] = useState(false);
  const handleComplete = (): void => {
    if (
      hasUnsavedNotes &&
      !window.confirm("Ci sono note di discussione non salvate. Vuoi concludere comunque l'assemblea?")
    ) {
      return;
    }
    complete();
  };
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <PresenceList participants={presenceParticipants} onToggle={toggle} onDelegate={delegate} />
        </div>
        <QuorumMeter
          current={assembly.presentMillesimi}
          required={assembly.quorumRequired}
          total={assembly.totalMillesimi}
          label="Millesimi presenti"
          showStatus={false}
        />
      </div>
      <PresidencyCard
        assemblyId={assembly.id}
        participants={participants}
        presidentId={assembly.presidentId ?? null}
        secretaryId={assembly.secretaryId ?? null}
        onReload={onReload}
      />
      <AgendaDiscussion
        assemblyId={assembly.id}
        items={assembly.agendaItems ?? []}
        onDirtyChange={setHasUnsavedNotes}
      />
      <AddSessionPointCard assemblyId={assembly.id} items={assembly.agendaItems ?? []} onReload={onReload} />
      <ResolutionForm assemblyId={assembly.id} agendaItems={assembly.agendaItems ?? []} onAdded={onReload} />
      <EditableResolutionsList assemblyId={assembly.id} resolutions={assembly.resolutions ?? []} onReload={onReload} />
      <div className="flex justify-end">
        <Button onClick={handleComplete}>
          <CheckCircle className="h-4 w-4 mr-2" />
          Concludi Assemblea
        </Button>
      </div>
    </div>
  );
}
