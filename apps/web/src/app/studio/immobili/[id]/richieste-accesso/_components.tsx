'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { TextField } from '@/components/ui/text-field';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiClientError } from '@/lib/api-client';
import { TITOLI, UNIT_TYPES, type Titolo, type UnitType } from '@civicozero/shared/types/enums';

export interface AccessRequestRow {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  codiceFiscale?: string;
  unitLabel?: string;
  notes?: string;
  rejectionReason?: string;
  processedByName?: string;
  processedAt?: string;
  createdAt: string;
}

interface UnitOption {
  id: string;
  number: string;
  millesimi: number;
}

interface ApproveDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  request: AccessRequestRow | null;
  buildingId: string;
  onApproved: () => void;
}

interface ApproveFormState {
  mode: 'existing' | 'new' | 'none';
  unitId: string;
  titolo: Titolo;
  newNumber: string;
  newFloor: string;
  newType: UnitType;
  newSqm: string;
  newMillesimi: string;
}

const EMPTY_APPROVE: ApproveFormState = {
  mode: 'existing',
  unitId: '',
  titolo: 'proprietario',
  newNumber: '',
  newFloor: '0',
  newType: 'appartamento',
  newSqm: '',
  newMillesimi: '',
};

interface ApprovePayload {
  unitId?: string;
  newUnit?: { number: string; floor: number; type: UnitType; sqm: number; millesimi: number };
  titolo?: Titolo;
}

function buildApprovePayload(state: ApproveFormState): ApprovePayload | { error: string } {
  if (state.mode === 'existing') {
    if (!state.unitId) {
      return { error: 'Seleziona un&apos;unità' };
    }
    return { unitId: state.unitId, titolo: state.titolo };
  }
  if (state.mode === 'new') {
    const sqm = Number(state.newSqm);
    const millesimi = Number(state.newMillesimi);
    if (!state.newNumber || !Number.isFinite(sqm) || !Number.isFinite(millesimi) || sqm <= 0) {
      return { error: 'Compila tutti i dati della nuova unità' };
    }
    return {
      newUnit: {
        number: state.newNumber,
        floor: Number(state.newFloor) || 0,
        type: state.newType,
        sqm,
        millesimi,
      },
      titolo: state.titolo,
    };
  }
  return {};
}

export function ApproveDialog(props: ApproveDialogProps): ReactElement {
  const { open, onOpenChange, request, buildingId, onApproved } = props;
  const [state, setState] = useState(EMPTY_APPROVE);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setState(EMPTY_APPROVE);
    void api<{ data: UnitOption[] }>(`/units?buildingId=${buildingId}&limit=100`)
      .then((res) => {
        setUnits(res.data);
      })
      .catch(() => {
        setUnits([]);
      });
  }, [open, buildingId]);

  const submit = async (): Promise<void> => {
    if (!request) {
      return;
    }
    const payload = buildApprovePayload(state);
    if ('error' in payload) {
      toast.error(payload.error);
      return;
    }
    setSubmitting(true);
    try {
      await api(`/access-requests/${request.id}/approve`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      toast.success('Richiesta approvata, invito inviato via email');
      onApproved();
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Errore durante l'approvazione";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Approva richiesta</DialogTitle>
          <DialogDescription>
            {request ? `${request.firstName} ${request.lastName} (${request.email})` : ''}
          </DialogDescription>
        </DialogHeader>
        <ApproveModeSelect
          mode={state.mode}
          onChange={(mode) => {
            setState((p) => ({ ...p, mode }));
          }}
        />
        {state.mode === 'existing' && <ApproveExistingFields state={state} setState={setState} units={units} />}
        {state.mode === 'new' && <ApproveNewUnitFields state={state} setState={setState} />}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={submitting}
          >
            Annulla
          </Button>
          <Button onClick={() => void submit()} disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
            Approva e invita
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ApproveModeSelect({
  mode,
  onChange,
}: {
  mode: ApproveFormState['mode'];
  onChange: (m: ApproveFormState['mode']) => void;
}): ReactElement {
  return (
    <ComboSelect
      label="Assegnazione unità"
      value={mode}
      onChange={(v) => {
        onChange(v as ApproveFormState['mode']);
      }}
      options={[
        { value: 'existing', label: 'Assegna a unità esistente' },
        { value: 'new', label: 'Crea nuova unità' },
        { value: 'none', label: 'Approva senza assegnare unità (la assegnerò dopo)' },
      ]}
    />
  );
}

function ApproveExistingFields({
  state,
  setState,
  units,
}: {
  state: ApproveFormState;
  setState: (fn: (p: ApproveFormState) => ApproveFormState) => void;
  units: UnitOption[];
}): ReactElement {
  return (
    <div className="space-y-3">
      <ComboSelect
        label="Unità"
        value={state.unitId}
        onChange={(v) => {
          setState((p) => ({ ...p, unitId: v }));
        }}
        options={units.map((u) => ({ value: u.id, label: `Unità ${u.number} (${String(u.millesimi)} mill.)` }))}
        searchable
        placeholder="Seleziona unità"
      />
      <ComboSelect
        label="Titolo"
        value={state.titolo}
        onChange={(v) => {
          setState((p) => ({ ...p, titolo: v as Titolo }));
        }}
        options={TITOLI.map((t) => ({ value: t, label: t.replace(/_/g, ' ') }))}
      />
    </div>
  );
}

function ApproveNewUnitFields({
  state,
  setState,
}: {
  state: ApproveFormState;
  setState: (fn: (p: ApproveFormState) => ApproveFormState) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <TextField
        label="Numero"
        id="nu-num"
        type="text"
        value={state.newNumber}
        onChange={(e) => {
          setState((p) => ({ ...p, newNumber: e.target.value }));
        }}
      />
      <TextField
        label="Piano"
        id="nu-floor"
        type="number"
        value={state.newFloor}
        onChange={(e) => {
          setState((p) => ({ ...p, newFloor: e.target.value }));
        }}
      />
      <ComboSelect
        label="Tipo"
        value={state.newType}
        onChange={(v) => {
          setState((p) => ({ ...p, newType: v as UnitType }));
        }}
        options={UNIT_TYPES.map((t) => ({ value: t, label: t.replace(/_/g, ' ') }))}
      />
      <ComboSelect
        label="Titolo"
        value={state.titolo}
        onChange={(v) => {
          setState((p) => ({ ...p, titolo: v as Titolo }));
        }}
        options={TITOLI.map((t) => ({ value: t, label: t.replace(/_/g, ' ') }))}
      />
      <TextField
        label="MQ"
        id="nu-sqm"
        type="number"
        value={state.newSqm}
        onChange={(e) => {
          setState((p) => ({ ...p, newSqm: e.target.value }));
        }}
      />
      <TextField
        label="Millesimi"
        id="nu-mill"
        type="number"
        value={state.newMillesimi}
        onChange={(e) => {
          setState((p) => ({ ...p, newMillesimi: e.target.value }));
        }}
      />
    </div>
  );
}

interface RejectDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  request: AccessRequestRow | null;
  onRejected: () => void;
}

export function RejectDialog({ open, onOpenChange, request, onRejected }: RejectDialogProps): ReactElement {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
    }
  }, [open]);

  const submit = async (): Promise<void> => {
    if (!request) {
      return;
    }
    setSubmitting(true);
    try {
      await api(`/access-requests/${request.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() || undefined }),
      });
      toast.success('Richiesta rifiutata');
      onRejected();
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Errore durante il rifiuto';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rifiuta richiesta</DialogTitle>
          <DialogDescription>
            {request ? `${request.firstName} ${request.lastName} (${request.email})` : ''}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <label htmlFor="rej-reason" className="text-sm font-medium">
            Motivo (opzionale)
          </label>
          <Textarea
            id="rej-reason"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            placeholder="Es. Persona non riconosciuta, dati incompleti..."
            rows={4}
            maxLength={500}
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={submitting}
          >
            Annulla
          </Button>
          <Button variant="destructive" onClick={() => void submit()} disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <X className="h-4 w-4 mr-2" />}
            Rifiuta
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
