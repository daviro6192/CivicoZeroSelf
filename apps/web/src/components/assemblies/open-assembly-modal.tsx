'use client';

import { type ReactElement, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import { DelegationSelect } from './delegation-select';
import { SummaryPanel } from './open-assembly-summary';
import {
  type Participant,
  applyPresenceDeltas,
  applyPresidency,
  computeEstimated,
  usePresenceSelection,
  usePresidency,
} from './open-assembly-presence';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  assemblyId: string;
  participants: Participant[];
  totalMillesimi: number;
  presidentId?: string;
  secretaryId?: string;
  onStarted: () => void;
}

function ParticipantRow({
  p,
  checked,
  delegation,
  others,
  onToggle,
  onDelegate,
}: {
  p: Participant;
  checked: boolean;
  delegation: string | null;
  others: Participant[];
  onToggle: () => void;
  onDelegate: (condominoId: string | null) => void;
}): ReactElement {
  const coOwner = p.millesimi === 0;
  return (
    <li className="py-2 border-b last:border-0">
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-3 cursor-pointer min-w-0">
          <Checkbox checked={checked} onCheckedChange={onToggle} />
          <span className={coOwner ? 'text-sm truncate text-muted-foreground' : 'text-sm truncate'}>
            {p.condominoName}
          </span>
          {p.rsvpStatus === 'confirmed' && (
            <Badge variant="secondary" className="text-xs">
              RSVP confermato
            </Badge>
          )}
        </label>
        <span className="text-xs font-mono text-muted-foreground">
          {coOwner ? '—' : `${String(p.millesimi)} mill.`}
        </span>
      </div>
      {!checked && (
        <div className="mt-2 pl-7">
          <DelegationSelect value={delegation} others={others} onChange={onDelegate} />
        </div>
      )}
    </li>
  );
}

function ModalBody({
  participants,
  selected,
  delegations,
  estimated,
  totals,
  presidency,
  heldDate,
  onHeldDate,
  onToggle,
  onDelegate,
}: {
  participants: Participant[];
  selected: Set<string>;
  delegations: Record<string, string>;
  estimated: { heads: number; millesimi: number };
  totals: { heads: number; millesimi: number };
  presidency: ReturnType<typeof usePresidency>;
  heldDate: string;
  onHeldDate: (v: string) => void;
  onToggle: (id: string) => void;
  onDelegate: (id: string, condominoId: string | null) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-2">
      <div className="lg:col-span-2 max-h-[60vh] overflow-auto">
        {participants.length === 0 ? (
          <div className="flex h-full min-h-[160px] items-center justify-center rounded border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nessun partecipante convocato per questa assemblea.
          </div>
        ) : (
          <ul className="divide-y">
            {participants.map((p) => (
              <ParticipantRow
                key={p.id}
                p={p}
                checked={selected.has(p.id)}
                delegation={delegations[p.id] ?? null}
                others={participants.filter((o) => o.condominoId !== p.condominoId)}
                onToggle={() => {
                  onToggle(p.id);
                }}
                onDelegate={(condominoId) => {
                  onDelegate(p.id, condominoId);
                }}
              />
            ))}
          </ul>
        )}
      </div>
      <SummaryPanel
        participants={participants}
        estimated={estimated}
        totals={totals}
        presidency={presidency}
        heldDate={heldDate}
        onHeldDate={onHeldDate}
      />
    </div>
  );
}

function notifyStarted(result: { status: string; convocation?: string }): void {
  if (result.status === 'deserta') {
    toast.warning('Quorum non raggiunto: assemblea andata deserta');
    return;
  }
  const conv = result.convocation === 'second' ? 'II' : 'I';
  toast.success(`Sessione aperta in ${conv} convocazione`);
}

async function startSession(assemblyId: string, heldDate: string): Promise<{ status: string; convocation?: string }> {
  return api<{ status: string; convocation?: string }>(`/assemblies/${assemblyId}/start`, {
    method: 'POST',
    body: JSON.stringify({ heldDate }),
  });
}

function ModalFooterButtons({
  submitting,
  canConfirm,
  onCancel,
  onConfirm,
}: {
  submitting: boolean;
  canConfirm: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}): ReactElement {
  return (
    <DialogFooter>
      <Button variant="outline" onClick={onCancel} disabled={submitting}>
        Annulla
      </Button>
      <Button disabled={submitting || !canConfirm} onClick={onConfirm}>
        {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
        Conferma e avvia
      </Button>
    </DialogFooter>
  );
}

export function OpenAssemblyModal({
  open,
  onOpenChange,
  assemblyId,
  participants,
  totalMillesimi,
  presidentId,
  secretaryId,
  onStarted,
}: Props): ReactElement {
  const { selected, delegations, toggle, setDelegation } = usePresenceSelection(open, participants);
  const presidency = usePresidency(open, presidentId, secretaryId);
  const [submitting, setSubmitting] = useState(false);
  // the held date must be an explicit choice: it decides whether the assembly runs in first or second call,
  // so it starts empty and blocks the confirm button until the administrator picks it
  const [heldDate, setHeldDate] = useState('');

  const totals = useMemo(
    () => ({ heads: participants.length, millesimi: totalMillesimi }),
    [participants.length, totalMillesimi],
  );
  const estimated = useMemo(
    () => computeEstimated(participants, selected, delegations),
    [participants, selected, delegations],
  );

  const handleConfirm = async (): Promise<void> => {
    setSubmitting(true);
    try {
      await applyPresenceDeltas(assemblyId, participants, selected, delegations);
      await applyPresidency(
        assemblyId,
        { president: presidency.president, secretary: presidency.secretary },
        { president: presidentId ?? null, secretary: secretaryId ?? null },
      );
      notifyStarted(await startSession(assemblyId, heldDate));
      onStarted();
      onOpenChange(false);
    } catch {
      toast.error("Errore durante l'apertura della sessione");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Apertura assemblea</DialogTitle>
          <DialogDescription>
            Conferma le presenze prima di avviare la sessione. Le spunte sono pre-popolate dagli RSVP confermati. Per
            gli assenti puoi indicare una delega a un altro partecipante.
          </DialogDescription>
        </DialogHeader>
        <ModalBody
          participants={participants}
          selected={selected}
          delegations={delegations}
          estimated={estimated}
          totals={totals}
          presidency={presidency}
          heldDate={heldDate}
          onHeldDate={setHeldDate}
          onToggle={toggle}
          onDelegate={setDelegation}
        />
        <ModalFooterButtons
          submitting={submitting}
          canConfirm={Boolean(heldDate)}
          onCancel={() => {
            onOpenChange(false);
          }}
          onConfirm={() => {
            void handleConfirm();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
