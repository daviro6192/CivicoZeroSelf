'use client';

import { type ReactElement, useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, ArrowLeftRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import type { UnitResponseDto } from '@civicozero/shared/dto/units';
import type { CondominoSummaryDto } from '@civicozero/shared/dto/condomini';
import { TextField } from '@/components/ui/text-field';
import {
  CurrentOwnerCard,
  ExistingCondominoSelect,
  InlineCondominoFields,
  EMPTY_INLINE,
  type InlineCondomino,
} from './_components';

interface PaginatedResponse<T> {
  data: T[];
}

type Mode = 'existing' | 'new';

interface TransferFormState {
  mode: Mode;
  newCondominoId: string;
  transferDate: string;
  inline: InlineCondomino;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildTransferPayload(state: TransferFormState): Record<string, unknown> {
  if (state.mode === 'existing') {
    return { transferDate: state.transferDate, newCondominoId: state.newCondominoId };
  }
  return {
    transferDate: state.transferDate,
    newCondomino: {
      firstName: state.inline.firstName,
      lastName: state.inline.lastName,
      email: state.inline.email,
      phone: state.inline.phone || undefined,
      codiceFiscale: state.inline.codiceFiscale || undefined,
    },
  };
}

function validateForm(state: TransferFormState): string | null {
  if (!state.transferDate) {
    return 'La data di trasferimento e obbligatoria';
  }
  if (state.mode === 'existing' && !state.newCondominoId) {
    return 'Seleziona un condomino esistente';
  }
  if (state.mode === 'new') {
    const { firstName, lastName, email } = state.inline;
    if (!firstName || !lastName || !email) {
      return 'Nome, cognome ed email sono obbligatori per il nuovo condomino';
    }
  }
  return null;
}

function useTransferData(
  buildingId: string,
  unitId: string,
): { unit: UnitResponseDto | null; candidates: CondominoSummaryDto[]; loading: boolean } {
  const [unit, setUnit] = useState<UnitResponseDto | null>(null);
  const [candidates, setCandidates] = useState<CondominoSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async (): Promise<void> => {
      setLoading(true);
      try {
        const [u, c] = await Promise.all([
          api<UnitResponseDto>(`/units/${unitId}`),
          api<PaginatedResponse<CondominoSummaryDto>>(`/condomini?buildingId=${buildingId}&limit=100`),
        ]);
        setUnit(u);
        setCandidates(c.data);
      } catch {
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [buildingId, unitId]);

  return { unit, candidates, loading };
}

function useTransferSubmit(
  unitId: string,
  buildingId: string,
): { submitting: boolean; submit: (state: TransferFormState) => Promise<void> } {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const submit = useCallback(
    async (state: TransferFormState): Promise<void> => {
      const error = validateForm(state);
      if (error) {
        toast.error(error);
        return;
      }
      setSubmitting(true);
      try {
        await api(`/units/${unitId}/transfer`, {
          method: 'POST',
          body: JSON.stringify(buildTransferPayload(state)),
        });
        toast.success('Trasferimento registrato');
        router.push(`/studio/immobili/${buildingId}/unita/${unitId}`);
      } catch {
      } finally {
        setSubmitting(false);
      }
    },
    [unitId, buildingId, router],
  );

  return { submitting, submit };
}

interface TransferFormProps {
  state: TransferFormState;
  onState: (updater: (prev: TransferFormState) => TransferFormState) => void;
  candidates: CondominoSummaryDto[];
  submitting: boolean;
  onSubmit: () => void;
  onCancel: () => void;
}

function ModeRadio({ mode, onChange }: { mode: Mode; onChange: (v: Mode) => void }): ReactElement {
  return (
    <RadioGroup
      value={mode}
      onValueChange={(v) => {
        onChange(v as Mode);
      }}
      className="flex gap-4"
    >
      <div className="flex items-center gap-2">
        <RadioGroupItem value="existing" id="mode-existing" />
        <Label htmlFor="mode-existing">Condomino esistente</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem value="new" id="mode-new" />
        <Label htmlFor="mode-new">Nuovo condomino</Label>
      </div>
    </RadioGroup>
  );
}

function TransferForm({ state, onState, candidates, submitting, onSubmit, onCancel }: TransferFormProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nuovo proprietario</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <ModeRadio
          mode={state.mode}
          onChange={(mode) => {
            onState((prev) => ({ ...prev, mode }));
          }}
        />
        {state.mode === 'existing' ? (
          <ExistingCondominoSelect
            candidates={candidates}
            value={state.newCondominoId}
            onChange={(id) => {
              onState((prev) => ({ ...prev, newCondominoId: id }));
            }}
          />
        ) : (
          <InlineCondominoFields
            value={state.inline}
            onChange={(updater) => {
              onState((prev) => ({ ...prev, inline: updater(prev.inline) }));
            }}
          />
        )}
        <TextField
          label="Data di trasferimento"
          type="text"
          id="transferDate"
          value={state.transferDate}
          onChange={(e) => {
            onState((prev) => ({ ...prev, transferDate: e.target.value }));
          }}
          required
        />
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Annulla
          </Button>
          <Button type="button" disabled={submitting} onClick={onSubmit}>
            {submitting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <ArrowLeftRight className="h-4 w-4 mr-2" />
            )}
            Conferma trasferimento
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function TransferPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const buildingId = typeof params.id === 'string' ? params.id : '';
  const unitId = typeof params.unitId === 'string' ? params.unitId : '';

  const { unit, candidates, loading } = useTransferData(buildingId, unitId);
  const { submitting, submit } = useTransferSubmit(unitId, buildingId);

  const [state, setState] = useState<TransferFormState>({
    mode: 'existing',
    newCondominoId: '',
    transferDate: todayIso(),
    inline: EMPTY_INLINE,
  });

  const currentCondominoIds = unit?.condomini.map((uc) => uc.condominoId) ?? [];
  const availableCandidates = useMemo(
    () => candidates.filter((c) => !currentCondominoIds.includes(c.id)),
    [candidates, currentCondominoIds],
  );

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!unit) {
    return (
      <div className="p-8">
        <p className="text-sm text-muted-foreground">Unità non trovata</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trasferimento unità"
        description="Cambio di proprietà dell'unità immobiliare"
        breadcrumbs={[
          { label: 'Immobili', href: '/studio/immobili' },
          { label: 'Dettaglio', href: `/studio/immobili/${buildingId}` },
          { label: 'Trasferimento' },
        ]}
      />
      <CurrentOwnerCard unit={unit} />
      <TransferForm
        state={state}
        onState={setState}
        candidates={availableCandidates}
        submitting={submitting}
        onSubmit={() => {
          void submit(state);
        }}
        onCancel={() => {
          router.back();
        }}
      />
    </div>
  );
}
