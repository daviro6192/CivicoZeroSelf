'use client';

import { type ReactElement, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { PlanGate } from '@/components/shared/plan-gate';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { useAiBalanceImport, type UseAiBalanceImport } from '@/hooks/use-ai-balance-import';
import { Step1, Step2, Step3, Step4Result, type BuildingOption } from './_steps';
import { useWizard, type WizardController, type WizardState, type WizardStep } from './_state';

function WizardNav({
  step,
  canAdvance,
  submitting,
  onBack,
  onAdvance,
  onSubmit,
}: {
  step: WizardStep;
  canAdvance: boolean;
  submitting: boolean;
  onBack: () => void;
  onAdvance: () => void;
  onSubmit: () => void;
}): ReactElement {
  return (
    <div className="flex justify-between">
      <Button variant="outline" disabled={step === 1} onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Indietro
      </Button>
      {step < 3 ? (
        <Button disabled={!canAdvance} onClick={onAdvance}>
          Avanti
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      ) : (
        <Button disabled={!canAdvance || submitting} onClick={onSubmit}>
          {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
          Crea bilancio
        </Button>
      )}
    </div>
  );
}

function WizardBody({
  controller,
  buildings,
  ai,
}: {
  controller: WizardController;
  buildings: BuildingOption[];
  ai: UseAiBalanceImport;
}): ReactElement | null {
  const { state, setState, reset } = controller;
  if (state.step === 1) {
    return (
      <Step1
        buildings={buildings}
        buildingId={state.buildingId}
        onBuildingChange={(id) => {
          setState((p) => ({ ...p, buildingId: id }));
        }}
        file={state.file}
        onFileChange={(f) => {
          setState((p) => ({ ...p, file: f }));
        }}
      />
    );
  }
  if (state.step === 2) {
    return <Step2 ai={ai} />;
  }
  if (state.step === 3) {
    return (
      <Step3
        lines={state.lines}
        year={state.year}
        type={state.type}
        confidence={ai.result?.parsed?.confidence ?? 0}
        onYearChange={(y) => {
          setState((p) => ({ ...p, year: y }));
        }}
        onTypeChange={(t) => {
          setState((p) => ({ ...p, type: t }));
        }}
        onLineChange={(idx, next) => {
          setState((p) => ({ ...p, lines: p.lines.map((l, i) => (i === idx ? next : l)) }));
        }}
        onLineRemove={(idx) => {
          setState((p) => ({ ...p, lines: p.lines.filter((_, i) => i !== idx) }));
        }}
      />
    );
  }
  if (state.created) {
    return <Step4Result result={state.created} onReset={reset} />;
  }
  return null;
}

function PageInner(): ReactElement {
  const router = useRouter();
  const params = useSearchParams();
  const buildings = useBuildingOptions();
  const initialBuilding = params.get('buildingId') ?? '';
  const ai = useAiBalanceImport();
  const controller = useWizard(initialBuilding, ai);
  const onBack = (): void => {
    controller.setState((p: WizardState) => ({ ...p, step: (p.step - 1) as WizardStep }));
  };

  return (
    <PlanGate feature="l'import bilancio AI" module="moduleAi">
      <div className="space-y-6">
        <PageHeader
          title="Import Bilancio AI"
          description="Carica un PDF o immagine del bilancio: l'AI estrae voci e importi."
          breadcrumbs={[{ label: 'Finanze', href: '/studio/finanze' }, { label: 'Import Bilancio AI' }]}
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
        <WizardBody controller={controller} buildings={buildings} ai={ai} />
        {controller.state.step < 4 && (
          <WizardNav
            step={controller.state.step}
            canAdvance={controller.canAdvance}
            submitting={controller.submitting}
            onBack={onBack}
            onAdvance={controller.onAdvance}
            onSubmit={() => void controller.onSubmit()}
          />
        )}
      </div>
    </PlanGate>
  );
}

export default function ImportBilancioAiPage(): ReactElement {
  return (
    <Suspense fallback={null}>
      <PageInner />
    </Suspense>
  );
}
