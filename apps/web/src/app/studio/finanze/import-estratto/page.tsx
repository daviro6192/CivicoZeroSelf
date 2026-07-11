'use client';

import { type ReactElement, Suspense, useState, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { PlanGate } from '@/components/shared/plan-gate';
import { BalanceProposalDialog } from '@/components/shared/balance-proposal-dialog';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { useBuildingOptions } from '@/hooks/use-building-options';
import type { BulkCreateTransactionsResponseDto } from '@civicozero/shared/dto/finance';
import {
  type ParsedFile,
  type ColumnMapping,
  type FieldKey,
  type MappedRow,
  parseFile,
  autoGuessMapping,
  mapRows,
  isMappingComplete,
} from './_wizard-lib';
import { Step1Upload, Step2Mapping, Step3Preview, Step4Result } from './_components';
import { AiImportFlow } from './_ai-flow';

type WizardStep = 1 | 2 | 3 | 4;

interface WizardState {
  step: WizardStep;
  buildingId: string;
  parsedFile: ParsedFile | null;
  mapping: ColumnMapping;
  result: BulkCreateTransactionsResponseDto | null;
  submitting: boolean;
}

function buildInitial(initialBuildingId: string): WizardState {
  return {
    step: 1,
    buildingId: initialBuildingId,
    parsedFile: null,
    mapping: {},
    result: null,
    submitting: false,
  };
}

function useWizard(initialBuildingId: string): {
  state: WizardState;
  setState: React.Dispatch<React.SetStateAction<WizardState>>;
  handleFile: (file: File | null) => void;
  updateMapping: (field: FieldKey, col: string | undefined) => void;
} {
  const [state, setState] = useState(() => buildInitial(initialBuildingId));

  const handleFile = useCallback((file: File | null) => {
    if (!file) {
      setState((p) => ({ ...p, parsedFile: null, mapping: {} }));
      return;
    }
    void parseFile(file)
      .then((parsed) => {
        setState((p) => ({ ...p, parsedFile: parsed, mapping: autoGuessMapping(parsed.headers) }));
      })
      .catch((err: unknown) => {
        toast.error(err instanceof Error ? err.message : 'Errore nel parsing');
      });
  }, []);

  const updateMapping = useCallback((field: FieldKey, col: string | undefined) => {
    setState((p) => {
      const entries = Object.entries(p.mapping).filter(([k]) => k !== field);
      if (col) {
        entries.push([field, col]);
      }
      return { ...p, mapping: Object.fromEntries(entries) };
    });
  }, []);

  return { state, setState, handleFile, updateMapping };
}

function computeCanAdvance(state: WizardState, validCount: number): boolean {
  if (state.step === 1) {
    return state.buildingId !== '' && state.parsedFile !== null;
  }
  if (state.step === 2) {
    return isMappingComplete(state.mapping);
  }
  if (state.step === 3) {
    return validCount > 0;
  }
  return false;
}

function WizardNav({
  step,
  canAdv,
  submitting,
  onBack,
  onNext,
  onSubmit,
}: {
  step: WizardStep;
  canAdv: boolean;
  submitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}): ReactElement {
  return (
    <div className="flex justify-between items-center">
      <Button type="button" variant="outline" disabled={step === 1} onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Indietro
      </Button>
      {step < 3 ? (
        <Button type="button" disabled={!canAdv} onClick={onNext}>
          Avanti
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      ) : (
        <Button type="button" disabled={!canAdv || submitting} onClick={onSubmit}>
          {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
          Importa
        </Button>
      )}
    </div>
  );
}

function WizardBody({
  state,
  buildings,
  mappedRows,
  onBuildingChange,
  onFileChange,
  onMappingChange,
  onReset,
}: {
  state: WizardState;
  buildings: { id: string; name: string }[];
  mappedRows: MappedRow[];
  onBuildingChange: (id: string) => void;
  onFileChange: (f: File | null) => void;
  onMappingChange: (field: FieldKey, col: string | undefined) => void;
  onReset: () => void;
}): ReactElement {
  if (state.step === 1) {
    return (
      <Step1Upload
        buildings={buildings}
        buildingId={state.buildingId}
        onBuildingChange={onBuildingChange}
        onFileChange={onFileChange}
        parsedFile={state.parsedFile}
      />
    );
  }
  if (state.step === 2 && state.parsedFile) {
    return <Step2Mapping parsedFile={state.parsedFile} mapping={state.mapping} onMappingChange={onMappingChange} />;
  }
  if (state.step === 3) {
    return <Step3Preview rows={mappedRows} />;
  }
  if (state.step === 4 && state.result) {
    return <Step4Result result={state.result} onReset={onReset} />;
  }
  return <div />;
}

function ManualImportFlow({
  buildings,
  initialBuildingId = '',
}: {
  buildings: { id: string; name: string }[];
  initialBuildingId?: string;
}): ReactElement {
  const { state, setState, handleFile, updateMapping } = useWizard(initialBuildingId);
  const [proposalsOpen, setProposalsOpen] = useState(false);
  const mappedRows = useMemo(
    () => (state.parsedFile ? mapRows(state.parsedFile.rows, state.mapping) : []),
    [state.parsedFile, state.mapping],
  );
  const validRows = useMemo(() => mappedRows.filter((r) => r.errors.length === 0), [mappedRows]);
  const canAdv = computeCanAdvance(state, validRows.length);

  const onSubmit = async (): Promise<void> => {
    setState((p) => ({ ...p, submitting: true }));
    try {
      const res = await api<BulkCreateTransactionsResponseDto>('/transactions/bulk', {
        method: 'POST',
        body: JSON.stringify({ buildingId: state.buildingId, items: validRows.map((r) => r.item) }),
      });
      setState((p) => ({ ...p, result: res, step: 4, submitting: false }));
      toast.success(`${String(res.totalCreated)} transazioni importate`);
      if (res.balanceProposals && res.balanceProposals.length > 0) {
        setProposalsOpen(true);
      }
    } catch {
      setState((p) => ({ ...p, submitting: false }));
    }
  };

  return (
    <>
      <WizardBody
        state={state}
        buildings={buildings}
        mappedRows={mappedRows}
        onBuildingChange={(id) => {
          setState((p) => ({ ...p, buildingId: id }));
        }}
        onFileChange={handleFile}
        onMappingChange={updateMapping}
        onReset={() => {
          setState(buildInitial(initialBuildingId));
        }}
      />
      {state.step < 4 && (
        <WizardNav
          step={state.step}
          canAdv={canAdv}
          submitting={state.submitting}
          onBack={() => {
            setState((p) => ({ ...p, step: (p.step - 1) as WizardStep }));
          }}
          onNext={() => {
            setState((p) => ({ ...p, step: (p.step + 1) as WizardStep }));
          }}
          onSubmit={() => void onSubmit()}
        />
      )}
      <BalanceProposalDialog
        proposals={state.result?.balanceProposals ?? []}
        open={proposalsOpen}
        onClose={() => {
          setProposalsOpen(false);
        }}
      />
    </>
  );
}

function ImportEstrattoPageInner(): ReactElement {
  const router = useRouter();
  const params = useSearchParams();
  const isAi = params.get('ai') === '1';
  const initialBuildingId = params.get('buildingId') ?? '';
  const buildings = useBuildingOptions();
  const aiModule = isAi ? 'moduleAi' : 'moduleFinance';
  const description = isAi
    ? 'Carica un PDF, immagine o foglio: l’AI estrae movimenti, categorizza e suggerisce match con rate e fornitori'
    : 'Carica un file CSV o XLSX per importare movimenti bancari';

  return (
    <PlanGate feature="l'import estratti conto" module={aiModule}>
      <div className="space-y-6">
        <PageHeader
          title={isAi ? 'Import Estratto Conto AI' : 'Import Estratto Conto'}
          description={description}
          breadcrumbs={[{ label: 'Finanze', href: '/studio/finanze' }, { label: 'Import Estratto Conto' }]}
          actions={
            <Button
              variant="outline"
              onClick={() => {
                router.push('/studio/finanze');
              }}
            >
              Torna alle finanze
            </Button>
          }
        />
        {isAi ? (
          <AiImportFlow buildings={buildings} initialBuildingId={initialBuildingId} />
        ) : (
          <ManualImportFlow buildings={buildings} initialBuildingId={initialBuildingId} />
        )}
      </div>
    </PlanGate>
  );
}

export default function ImportEstrattoPage(): ReactElement {
  return (
    <Suspense fallback={null}>
      <ImportEstrattoPageInner />
    </Suspense>
  );
}
