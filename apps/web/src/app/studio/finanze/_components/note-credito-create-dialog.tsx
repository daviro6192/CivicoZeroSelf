'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ComboSelect } from '@/components/ui/combo-select';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { TextareaField } from '@/components/ui/textarea-field';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import { CREDIT_NOTE_DESCRIPTION_MAX, CREDIT_NOTE_DESCRIPTION_MIN } from '@/lib/validators';
import { toast } from 'sonner';
import type { RateResponseDto } from '@civicozero/shared/dto/finance';
import { useCondominoUnits, useRatesForCondomino, type UnitOption } from './note-credito-form-hooks';

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);

const CREDIT_NOTE_TYPES = [
  { value: 'refund', label: 'Rimborso' },
  { value: 'adjustment', label: 'Conguaglio' },
  { value: 'correction', label: 'Correzione' },
];

interface CondominoOption {
  id: string;
  firstName: string;
  lastName: string;
}

interface CreateNoteDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  buildingId: string;
  condomini: CondominoOption[];
  onCreated: () => void;
}

interface FormState {
  condominoId: string;
  unitId: string;
  type: string;
  amount: string;
  description: string;
  rateId: string;
}

const EMPTY_STATE: FormState = {
  condominoId: '',
  unitId: '',
  type: 'refund',
  amount: '',
  description: '',
  rateId: '',
};

function CondominoPicker({
  state,
  onChange,
  condomini,
}: {
  state: FormState;
  onChange: (next: FormState) => void;
  condomini: CondominoOption[];
}): ReactElement {
  return (
    <ComboSelect
      label="Condomino (opzionale)"
      value={state.condominoId}
      onChange={(v) => {
        onChange({ ...state, condominoId: v, unitId: '', rateId: '' });
      }}
      options={[
        { value: '', label: 'Nessuno (nota al condominio)' },
        ...condomini.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` })),
      ]}
      searchable
      placeholder="Seleziona condomino"
    />
  );
}

function UnitPicker({
  state,
  onChange,
  units,
}: {
  state: FormState;
  onChange: (next: FormState) => void;
  units: UnitOption[];
}): ReactElement | null {
  if (!state.condominoId || units.length === 0) {
    return null;
  }
  return (
    <ComboSelect
      label="Unità (opzionale)"
      value={state.unitId}
      onChange={(v) => {
        onChange({ ...state, unitId: v, rateId: '' });
      }}
      options={[
        { value: '', label: 'Nessuna unità specifica' },
        ...units.map((u) => ({
          value: u.unitId,
          label: `Unità ${u.unitNumber} (piano ${String(u.floor)})`,
        })),
      ]}
      placeholder="Seleziona unità"
    />
  );
}

function RatePicker({
  state,
  onChange,
  rates,
}: {
  state: FormState;
  onChange: (next: FormState) => void;
  rates: RateResponseDto[];
}): ReactElement | null {
  if (rates.length === 0) {
    return null;
  }
  return (
    <ComboSelect
      label="Rata collegata (opzionale)"
      value={state.rateId}
      onChange={(v) => {
        onChange({ ...state, rateId: v });
      }}
      options={[
        { value: '', label: 'Nessuna' },
        ...rates.map((r) => ({
          value: r.id,
          label: `${String(r.year)} ${r.quarter} - ${fmt(r.amount - r.paidAmount)} residuo`,
        })),
      ]}
    />
  );
}

function NoteFormFields({
  state,
  onChange,
  condomini,
  units,
  rates,
}: {
  state: FormState;
  onChange: (next: FormState) => void;
  condomini: CondominoOption[];
  units: UnitOption[];
  rates: RateResponseDto[];
}): ReactElement {
  return (
    <div className="space-y-4">
      <CondominoPicker state={state} onChange={onChange} condomini={condomini} />
      <UnitPicker state={state} onChange={onChange} units={units} />
      <ComboSelect
        label="Tipo"
        value={state.type}
        onChange={(v) => {
          onChange({ ...state, type: v });
        }}
        options={CREDIT_NOTE_TYPES}
      />
      <TextField
        label="Importo"
        type="number"
        id="cn-amount"
        value={state.amount}
        placeholder="0.00"
        min="0.01"
        step="0.01"
        onChange={(e) => {
          onChange({ ...state, amount: e.target.value });
        }}
      />
      <TextareaField
        label="Descrizione"
        id="cn-desc"
        value={state.description}
        onChange={(e) => {
          onChange({ ...state, description: e.target.value });
        }}
        rows={3}
        placeholder="Motivazione (min. 5 caratteri)"
        minLength={CREDIT_NOTE_DESCRIPTION_MIN}
        maxLength={CREDIT_NOTE_DESCRIPTION_MAX}
      />
      <RatePicker state={state} onChange={onChange} rates={rates} />
    </div>
  );
}

export function CreateNoteDialog({
  open,
  onOpenChange,
  buildingId,
  condomini,
  onCreated,
}: CreateNoteDialogProps): ReactElement {
  const [state, setState] = useState(EMPTY_STATE);
  const [submitting, setSubmitting] = useState(false);
  const units = useCondominoUnits(state.condominoId);
  const rates = useRatesForCondomino(state.condominoId, buildingId);

  useEffect(() => {
    if (!open) {
      setState(EMPTY_STATE);
    }
  }, [open]);

  useEffect(() => {
    if (units.length === 1 && state.unitId === '' && units[0]) {
      const only = units[0];
      setState((prev) => ({ ...prev, unitId: only.unitId }));
    }
  }, [units, state.unitId]);

  const canSubmit =
    state.amount !== '' &&
    parseFloat(state.amount) > 0 &&
    state.description.length >= CREDIT_NOTE_DESCRIPTION_MIN &&
    state.description.length <= CREDIT_NOTE_DESCRIPTION_MAX &&
    !submitting;

  const handleSubmit = async (): Promise<void> => {
    setSubmitting(true);
    try {
      await api('/credit-notes', {
        method: 'POST',
        body: JSON.stringify({
          buildingId,
          ...(state.unitId && { unitId: state.unitId }),
          type: state.type,
          amount: parseFloat(state.amount),
          description: state.description,
          ...(state.rateId && { rateId: state.rateId }),
        }),
      });
      toast.success('Nota di credito creata');
      onCreated();
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Errore creazione');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuova nota di credito</DialogTitle>
          <DialogDescription>
            Genera automaticamente una transazione in entrata e aggiorna la rata se collegata
          </DialogDescription>
        </DialogHeader>
        <NoteFormFields state={state} onChange={setState} condomini={condomini} units={units} rates={rates} />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Annulla
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={!canSubmit}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Crea
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
