'use client';

import { type ReactElement, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Label } from '@/components/ui/label';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { toast } from 'sonner';
import { api, ApiClientError } from '@/lib/api-client';
import { errorToMessage } from '@/lib/error-messages';
import { ASSEMBLY_TITLE_MAX } from '@/lib/validators';

interface AssemblyConstraints {
  minNoticeDays: number;
  minDate: string;
}

interface EditableAssembly {
  id: string;
  title: string;
  date: string;
  time: string;
  endTime?: string;
  location: string;
  firstCall?: string;
  secondCall?: string;
}

function isoToDatetimeLocal(iso: string | undefined): string {
  if (!iso) {
    return '';
  }
  const d = new Date(iso);
  const tzo = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzo).toISOString().slice(0, 16);
}

function datetimeLocalToIso(local: string): string | null {
  if (!local) {
    return null;
  }
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// drafts created before this change keep their first call by falling back to the existing date/time
function combineToDatetimeLocal(date: string, time: string): string {
  const day = date.split('T')[0] ?? date;
  return day ? `${day}T${time || '00:00'}` : '';
}

// an assembly is always held in first or second call: its date/time is the first call
function deriveDateTime(datetimeLocal: string): { date: string; time: string } {
  const [day, t] = datetimeLocal.split('T');
  return { date: day ?? '', time: (t ?? '').slice(0, 5) };
}

function convocationError(firstCall: string, secondCall: string): string | null {
  if (!firstCall || !secondCall) {
    return null;
  }
  const first = new Date(firstCall);
  const second = new Date(secondCall);
  if (Number.isNaN(first.getTime()) || Number.isNaN(second.getTime())) {
    return null;
  }
  if (first.toDateString() === second.toDateString()) {
    return 'La seconda convocazione deve essere in un giorno diverso dalla prima';
  }
  if (second <= first) {
    return 'La seconda convocazione deve essere successiva alla prima';
  }
  return null;
}

interface EditableState {
  title: string;
  setTitle: (v: string) => void;
  location: string;
  setLocation: (v: string) => void;
  firstCall: string;
  setFirstCall: (v: string) => void;
  secondCall: string;
  setSecondCall: (v: string) => void;
}

function useEditableState(assembly: EditableAssembly): EditableState {
  const [title, setTitle] = useState(assembly.title);
  const [location, setLocation] = useState(assembly.location);
  const [firstCall, setFirstCall] = useState(
    assembly.firstCall ? isoToDatetimeLocal(assembly.firstCall) : combineToDatetimeLocal(assembly.date, assembly.time),
  );
  const [secondCall, setSecondCall] = useState(isoToDatetimeLocal(assembly.secondCall));
  return { title, setTitle, location, setLocation, firstCall, setFirstCall, secondCall, setSecondCall };
}

function ConvocationHint({ constraints }: { constraints: AssemblyConstraints | null }): ReactElement | null {
  if (!constraints) {
    return null;
  }
  return (
    <p className="text-xs text-muted-foreground">
      Almeno {String(constraints.minNoticeDays)} giorni di preavviso. La data dell&apos;assemblea è quella della prima
      convocazione; la seconda deve essere in un giorno diverso.
    </p>
  );
}

function ConvocationCallsFields({
  s,
  constraints,
}: {
  s: EditableState;
  constraints: AssemblyConstraints | null;
}): ReactElement {
  const min = constraints ? `${constraints.minDate}T00:00` : undefined;
  const error = convocationError(s.firstCall, s.secondCall);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="bozza-first-call">Prima convocazione</Label>
          <DateTimePicker id="bozza-first-call" min={min} value={s.firstCall} onChange={s.setFirstCall} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bozza-second-call">Seconda convocazione</Label>
          <DateTimePicker id="bozza-second-call" min={min} value={s.secondCall} onChange={s.setSecondCall} />
        </div>
      </div>
      <ConvocationHint constraints={constraints} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function EditableBody({ s, constraints }: { s: EditableState; constraints: AssemblyConstraints | null }): ReactElement {
  return (
    <>
      <TextField
        label="Titolo"
        type="text"
        value={s.title}
        maxLength={ASSEMBLY_TITLE_MAX}
        onChange={(e) => {
          s.setTitle(e.target.value);
        }}
      />
      <TextField
        label="Luogo"
        type="text"
        value={s.location}
        onChange={(e) => {
          s.setLocation(e.target.value);
        }}
      />
      <ConvocationCallsFields s={s} constraints={constraints} />
    </>
  );
}

export function EditableFields({
  assembly,
  constraints,
  onSaved,
}: {
  assembly: EditableAssembly;
  constraints: AssemblyConstraints | null;
  onSaved: () => void;
}): ReactElement {
  const s = useEditableState(assembly);
  const canSave = Boolean(
    s.title && s.location && s.firstCall && s.secondCall && !convocationError(s.firstCall, s.secondCall),
  );

  const handleSave = async (): Promise<void> => {
    const { date, time } = deriveDateTime(s.firstCall);
    try {
      await api(`/assemblies/${assembly.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: s.title,
          date,
          time,
          location: s.location,
          firstCall: datetimeLocalToIso(s.firstCall),
          secondCall: datetimeLocalToIso(s.secondCall),
        }),
      });
      toast.success('Assemblea aggiornata');
      onSaved();
    } catch (err) {
      if (!(err instanceof ApiClientError)) {
        toast.error(errorToMessage(err, 'Errore nel salvataggio delle modifiche'));
      }
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dettagli</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <EditableBody s={s} constraints={constraints} />
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            disabled={!canSave}
            onClick={() => {
              void handleSave();
            }}
          >
            Salva modifiche
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
