'use client';

import { type ReactElement, useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Gavel } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { api, ApiClientError } from '@/lib/api-client';
import { errorToMessage } from '@/lib/error-messages';

import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';
import { DateTimePicker } from '@/components/ui/date-time-picker';

interface FormData {
  buildingId: string;
  type: string;
  title: string;
  location: string;
  firstCall: string;
  secondCall: string;
}

const TYPE_OPTIONS = [
  { value: 'ordinaria', label: 'Ordinaria' },
  { value: 'straordinaria', label: 'Straordinaria' },
];

const TITLE_MIN = 5;
const TITLE_MAX = 200;

interface AssemblyConstraints {
  minNoticeDays: number;
  minDate: string;
}

function useAssemblyConstraints(): AssemblyConstraints | null {
  const [constraints, setConstraints] = useState<AssemblyConstraints | null>(null);
  useEffect(() => {
    void api<AssemblyConstraints>('/assemblies/constraints')
      .then(setConstraints)
      .catch(() => {
        setConstraints(null);
      });
  }, []);
  return constraints;
}

function toMinDateTimeLocal(constraints: AssemblyConstraints | null): string | undefined {
  if (!constraints) {
    return undefined;
  }
  return `${constraints.minDate}T00:00`;
}

function toIsoOrUndefined(datetimeLocal: string): string | undefined {
  if (!datetimeLocal) {
    return undefined;
  }
  const d = new Date(datetimeLocal);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

// an assembly is always held in first or second call: its date/time is the first call
function deriveDateTime(firstCall: string): { date: string; time: string } {
  const [datePart, timePart] = firstCall.split('T');
  return { date: datePart ?? '', time: (timePart ?? '').slice(0, 5) };
}

function convocationError(form: FormData): string | null {
  if (!form.firstCall || !form.secondCall) {
    return null;
  }
  const first = new Date(form.firstCall);
  const second = new Date(form.secondCall);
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

async function submitAssembly(form: FormData): Promise<string> {
  const { date, time } = deriveDateTime(form.firstCall);
  const result = await api<{ id: string }>('/assemblies', {
    method: 'POST',
    body: JSON.stringify({
      title: form.title,
      buildingId: form.buildingId,
      type: form.type,
      date,
      time,
      location: form.location,
      firstCall: toIsoOrUndefined(form.firstCall),
      secondCall: toIsoOrUndefined(form.secondCall),
    }),
  });
  return result.id;
}

function isValid(form: FormData): boolean {
  return Boolean(
    form.buildingId && form.title && form.firstCall && form.secondCall && form.location && !convocationError(form),
  );
}

interface FormFieldProps {
  form: FormData;
  onField: (key: keyof FormData, value: string) => void;
  constraints: AssemblyConstraints | null;
}

function BasicFields({
  form,
  onField,
  buildings,
}: Omit<FormFieldProps, 'constraints'> & { buildings: { id: string; name: string }[] }): ReactElement {
  const opts = [{ value: '', label: 'Seleziona immobile' }, ...buildings.map((b) => ({ value: b.id, label: b.name }))];
  return (
    <>
      <FormField label="Immobile">
        <ComboSelect
          value={form.buildingId}
          onChange={(v) => {
            onField('buildingId', v);
          }}
          options={opts}
          searchable
          placeholder="Seleziona immobile"
        />
      </FormField>
      <FormField label="Tipo">
        <ComboSelect
          value={form.type}
          onChange={(v) => {
            onField('type', v);
          }}
          options={TYPE_OPTIONS}
        />
      </FormField>
      <TextField
        label="Titolo"
        type="text"
        value={form.title}
        placeholder="es. Assemblea ordinaria annuale 2026"
        minLength={TITLE_MIN}
        maxLength={TITLE_MAX}
        hint={`Tra ${String(TITLE_MIN)} e ${String(TITLE_MAX)} caratteri`}
        onChange={(e) => {
          onField('title', e.target.value);
        }}
      />
      <TextField
        label="Luogo"
        type="text"
        value={form.location}
        placeholder="es. Sala condominiale, piano terra"
        onChange={(e) => {
          onField('location', e.target.value);
        }}
      />
    </>
  );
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

function ConvocationFields({ form, onField, constraints }: FormFieldProps): ReactElement {
  const min = toMinDateTimeLocal(constraints);
  const error = convocationError(form);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="Prima convocazione">
          <DateTimePicker
            min={min}
            value={form.firstCall}
            onChange={(v) => {
              onField('firstCall', v);
            }}
          />
        </FormField>
        <FormField label="Seconda convocazione">
          <DateTimePicker
            min={min}
            value={form.secondCall}
            onChange={(v) => {
              onField('secondCall', v);
            }}
          />
        </FormField>
      </div>
      <ConvocationHint constraints={constraints} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function AssemblyForm({
  form,
  buildings,
  onField,
  constraints,
}: {
  form: FormData;
  buildings: { id: string; name: string }[];
  onField: (key: keyof FormData, value: string) => void;
  constraints: AssemblyConstraints | null;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gavel className="h-5 w-5" />
          Dettagli Assemblea
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <BasicFields form={form} onField={onField} buildings={buildings} />
        <ConvocationFields form={form} onField={onField} constraints={constraints} />
      </CardContent>
    </Card>
  );
}

function AssemblyCreatePageInner(): ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buildings = useBuildingOptions();
  const constraints = useAssemblyConstraints();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    buildingId: searchParams.get('buildingId') ?? '',
    type: 'ordinaria',
    title: '',
    location: '',
    firstCall: '',
    secondCall: '',
  });

  const onField = (key: keyof FormData, value: string): void => {
    setForm((p) => ({ ...p, [key]: value }));
  };

  const handleSubmit = async (): Promise<void> => {
    setSubmitting(true);
    try {
      const id = await submitAssembly(form);
      toast.success('Assemblea creata');
      router.push(`/studio/assemblee/${id}`);
    } catch (err) {
      // gli errori API mostrano gia il messaggio reale tramite ApiErrorListener; qui solo i casi di rete
      if (!(err instanceof ApiClientError)) {
        toast.error(errorToMessage(err, "Errore nella creazione dell'assemblea"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Nuova Assemblea"
        breadcrumbs={[{ label: 'Assemblee', href: '/studio/assemblee' }, { label: 'Nuova Assemblea' }]}
      />
      <div className="max-w-2xl mx-auto space-y-6">
        <AssemblyForm form={form} buildings={buildings} onField={onField} constraints={constraints} />
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => {
              router.back();
            }}
          >
            Annulla
          </Button>
          <Button
            className="w-full sm:w-auto"
            onClick={() => {
              void handleSubmit();
            }}
            disabled={!isValid(form) || submitting}
          >
            Crea Assemblea
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AssemblyCreatePage(): ReactElement {
  return (
    <Suspense>
      <AssemblyCreatePageInner />
    </Suspense>
  );
}
