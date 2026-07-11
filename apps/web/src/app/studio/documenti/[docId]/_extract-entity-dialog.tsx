'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import type { DocumentResponseDto, AiJobResponseDto } from '@civicozero/shared';
import type { EntityExtractionType } from '@civicozero/shared/types/enums';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import { InvoiceFields, type InvoiceFormState } from './_extract-form-invoice';
import { BalanceSheetFields, type BalanceSheetFormState } from './_extract-form-balance-sheet';
import { AssemblyFields, type AssemblyFormState } from './_extract-form-assembly';
import { submitInvoice, submitBalanceSheet, submitAssembly } from './_extract-entity-submit';
import { emptyForm, formFromResult, type FormUnion } from './_extract-entity-empty';

const POLL_INTERVAL_MS = 1500;
const MAX_POLLS = 60;
const TERMINAL = new Set(['completed', 'failed', 'dead']);

const TITLES: Record<EntityExtractionType, string> = {
  invoice: 'Importa come Fattura',
  balance_sheet: 'Importa come Bilancio',
  assembly: 'Importa come Assemblea',
};

type Phase = 'idle' | 'extracting' | 'preview' | 'saving' | 'failed';

interface JobResult {
  parsed?: { entityType: EntityExtractionType; data: unknown };
}

async function pollUntilDone(jobId: string): Promise<AiJobResponseDto> {
  let attempts = 0;
  let job = await api<AiJobResponseDto>(`/ai/jobs/${jobId}`, { silent: true });
  while (!TERMINAL.has(job.status) && attempts < MAX_POLLS) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    job = await api<AiJobResponseDto>(`/ai/jobs/${jobId}`, { silent: true });
    attempts += 1;
  }
  return job;
}

interface Props {
  doc: DocumentResponseDto;
  entityType: EntityExtractionType;
  onClose: () => void;
  onCreated: (doc: DocumentResponseDto) => void;
}

export function ExtractEntityDialog({ doc, entityType, onClose, onCreated }: Props): ReactElement {
  const state = useExtractionState(doc, entityType, onCreated);
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            {TITLES[entityType]}
          </DialogTitle>
          <DialogDescription>
            L&apos;AI estrae i dati dal documento, verifica i campi prima di confermare.
          </DialogDescription>
        </DialogHeader>
        <DialogBody
          phase={state.phase}
          errorMsg={state.errorMsg}
          union={state.union}
          setUnion={state.setUnion}
          buildingId={doc.buildingId ?? ''}
          onRetry={state.extract}
        />
        <DialogFooterArea phase={state.phase} onClose={onClose} onSubmit={state.handleSubmit} />
      </DialogContent>
    </Dialog>
  );
}

interface ExtractionState {
  phase: Phase;
  errorMsg: string | null;
  union: FormUnion;
  setUnion: (u: FormUnion) => void;
  extract: () => Promise<void>;
  handleSubmit: () => Promise<void>;
}

function useExtractionState(
  doc: DocumentResponseDto,
  entityType: EntityExtractionType,
  onCreated: (doc: DocumentResponseDto) => void,
): ExtractionState {
  const [phase, setPhase] = useState<Phase>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [union, setUnion] = useState<FormUnion>(() => emptyForm(entityType));

  const extract = useCallback(async () => {
    setPhase('extracting');
    setErrorMsg(null);
    try {
      const job = await api<AiJobResponseDto>(`/documents/${doc.id}/extract-entity`, {
        method: 'POST',
        body: JSON.stringify({ entityType }),
      });
      const final = await pollUntilDone(job.jobId);
      if (final.status !== 'completed') {
        setErrorMsg(final.error ?? 'Estrazione fallita');
        setPhase('failed');
        return;
      }
      const result = final.result as JobResult | undefined;
      if (!result?.parsed?.data) {
        setErrorMsg('Il documento non contiene dati strutturati riconoscibili');
        setPhase('failed');
        return;
      }
      setUnion(formFromResult(entityType, result.parsed.data));
      setPhase('preview');
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Errore');
      setPhase('failed');
    }
  }, [doc.id, entityType]);

  useEffect(() => {
    void extract();
  }, [extract]);

  const handleSubmit = useCallback(async () => {
    setPhase('saving');
    try {
      if (union.kind === 'invoice') {
        await submitInvoice(doc, union.form);
      } else if (union.kind === 'balance_sheet') {
        await submitBalanceSheet(doc, union.form);
      } else {
        await submitAssembly(doc, union.form);
      }
      toast.success('Entita creata');
      const fresh = await api<DocumentResponseDto>(`/documents/${doc.id}`);
      onCreated(fresh);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Errore creazione');
      setPhase('preview');
    }
  }, [doc, onCreated, union]);

  return { phase, errorMsg, union, setUnion, extract, handleSubmit };
}

function DialogFooterArea({
  phase,
  onClose,
  onSubmit,
}: {
  phase: Phase;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}): ReactElement {
  if (phase === 'preview' || phase === 'saving') {
    return (
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={phase === 'saving'}>
          Annulla
        </Button>
        <Button
          onClick={() => {
            void onSubmit();
          }}
          disabled={phase === 'saving'}
        >
          {phase === 'saving' ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Creazione...
            </>
          ) : (
            'Crea entita'
          )}
        </Button>
      </DialogFooter>
    );
  }
  return (
    <DialogFooter>
      <Button variant="outline" onClick={onClose}>
        Chiudi
      </Button>
    </DialogFooter>
  );
}

function DialogBody({
  phase,
  errorMsg,
  union,
  setUnion,
  buildingId,
  onRetry,
}: {
  phase: Phase;
  errorMsg: string | null;
  union: FormUnion;
  setUnion: (u: FormUnion) => void;
  buildingId: string;
  onRetry: () => Promise<void>;
}): ReactElement {
  if (phase === 'extracting' || phase === 'idle') {
    return (
      <div className="py-8 flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Estrazione AI in corso...</p>
      </div>
    );
  }
  if (phase === 'failed') {
    return (
      <div className="py-8 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-destructive">{errorMsg ?? 'Errore'}</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void onRetry();
          }}
        >
          Riprova
        </Button>
      </div>
    );
  }
  return <FormSwitcher union={union} setUnion={setUnion} buildingId={buildingId} />;
}

function FormSwitcher({
  union,
  setUnion,
  buildingId,
}: {
  union: FormUnion;
  setUnion: (u: FormUnion) => void;
  buildingId: string;
}): ReactElement {
  if (union.kind === 'invoice') {
    const update = <K extends keyof InvoiceFormState>(k: K, v: InvoiceFormState[K]): void => {
      setUnion({ kind: 'invoice', form: { ...union.form, [k]: v } });
    };
    return <InvoiceFields form={union.form} buildingId={buildingId} update={update} />;
  }
  if (union.kind === 'balance_sheet') {
    const update = <K extends keyof BalanceSheetFormState>(k: K, v: BalanceSheetFormState[K]): void => {
      setUnion({ kind: 'balance_sheet', form: { ...union.form, [k]: v } });
    };
    return <BalanceSheetFields form={union.form} update={update} />;
  }
  const update = <K extends keyof AssemblyFormState>(k: K, v: AssemblyFormState[K]): void => {
    setUnion({ kind: 'assembly', form: { ...union.form, [k]: v } });
  };
  return <AssemblyFields form={union.form} update={update} />;
}
