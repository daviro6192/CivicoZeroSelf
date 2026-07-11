'use client';

import { type ReactElement, useState, useCallback, useMemo } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { BalanceProposalDialog } from '@/components/shared/balance-proposal-dialog';
import type { BulkCreateTransactionsResponseDto } from '@civicozero/shared/dto/finance';
import {
  useAiBankStatement,
  type UseAiBankStatement,
  type BankStatementParsedItem,
} from '@/hooks/use-ai-bank-statement';
import { Step4Result } from './_components';
import { Step1AiUpload, Step2AiProcessing, Step3AiPreview, type BuildingOption } from './_ai-steps';

type AiStep = 1 | 2 | 3 | 4;

const DEFAULT_THRESHOLD = 0.85;

interface AiState {
  step: AiStep;
  buildingId: string;
  file: File | null;
  threshold: number;
  selected: Set<number>;
  result: BulkCreateTransactionsResponseDto | null;
  submitting: boolean;
}

function buildInitialState(initialBuildingId: string): AiState {
  return {
    step: 1,
    buildingId: initialBuildingId,
    file: null,
    threshold: DEFAULT_THRESHOLD,
    selected: new Set<number>(),
    result: null,
    submitting: false,
  };
}

function buildSelectedFromThreshold(items: BankStatementParsedItem[], threshold: number): Set<number> {
  const out = new Set<number>();
  items.forEach((it, idx) => {
    if (Math.min(it.confidenceParse, it.confidenceCategory) >= threshold) {
      out.add(idx);
    }
  });
  return out;
}

function canAdvance(state: AiState, items: BankStatementParsedItem[], aiStatus: string): boolean {
  if (state.step === 1) {
    return state.buildingId !== '' && state.file !== null;
  }
  if (state.step === 2) {
    return aiStatus === 'completed' && items.length > 0;
  }
  if (state.step === 3) {
    return state.selected.size > 0;
  }
  return false;
}

function AiBody({
  state,
  ai,
  buildings,
  items,
  setState,
  onReset,
}: {
  state: AiState;
  ai: UseAiBankStatement;
  buildings: BuildingOption[];
  items: BankStatementParsedItem[];
  setState: React.Dispatch<React.SetStateAction<AiState>>;
  onReset: () => void;
}): ReactElement | null {
  const onThresholdChange = (v: number): void => {
    setState((p) => ({ ...p, threshold: v, selected: buildSelectedFromThreshold(items, v) }));
  };
  const onToggle = (idx: number): void => {
    setState((p) => {
      const next = new Set(p.selected);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return { ...p, selected: next };
    });
  };
  if (state.step === 1) {
    return (
      <Step1AiUpload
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
    return <Step2AiProcessing summary={ai} />;
  }
  if (state.step === 3) {
    return (
      <Step3AiPreview
        items={items}
        selectedIdx={state.selected}
        onToggle={onToggle}
        threshold={state.threshold}
        onThresholdChange={onThresholdChange}
      />
    );
  }
  if (state.result) {
    return <Step4Result result={state.result} onReset={onReset} />;
  }
  return null;
}

function AiNav({
  state,
  canAdv,
  onBack,
  onNext,
  onSubmit,
}: {
  state: AiState;
  canAdv: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}): ReactElement {
  return (
    <div className="flex justify-between">
      <Button type="button" variant="outline" disabled={state.step === 1} onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Indietro
      </Button>
      {state.step < 3 ? (
        <Button type="button" disabled={!canAdv} onClick={onNext}>
          Avanti
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      ) : (
        <Button type="button" disabled={!canAdv || state.submitting} onClick={onSubmit}>
          {state.submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
          Importa selezionati
        </Button>
      )}
    </div>
  );
}

async function submitImport(
  buildingId: string,
  items: BankStatementParsedItem[],
  selected: Set<number>,
): Promise<BulkCreateTransactionsResponseDto> {
  const chosen = items.filter((_, idx) => selected.has(idx));
  return api<BulkCreateTransactionsResponseDto>('/transactions/bulk', {
    method: 'POST',
    body: JSON.stringify({
      buildingId,
      items: chosen.map((it) => ({
        date: it.date,
        description: it.description,
        amount: Math.abs(it.amount),
        type: it.type,
        category: it.category,
      })),
    }),
  });
}

export function AiImportFlow({
  buildings,
  initialBuildingId = '',
}: {
  buildings: BuildingOption[];
  initialBuildingId?: string;
}): ReactElement {
  const [state, setState] = useState(() => buildInitialState(initialBuildingId));
  const [proposalsOpen, setProposalsOpen] = useState(false);
  const ai = useAiBankStatement();
  const items = useMemo(() => ai.result?.parsed?.items ?? [], [ai.result]);

  const advance = useCallback(async (): Promise<void> => {
    if (state.step === 1) {
      if (!state.file) {
        return;
      }
      await ai.start(state.file, state.buildingId);
      setState((p) => ({ ...p, step: 2 }));
      return;
    }
    if (state.step === 2 && ai.status === 'completed') {
      setState((p) => ({ ...p, step: 3, selected: buildSelectedFromThreshold(items, p.threshold) }));
    }
  }, [state.step, state.file, state.buildingId, ai, items]);

  const onSubmit = useCallback(async (): Promise<void> => {
    setState((p) => ({ ...p, submitting: true }));
    try {
      const res = await submitImport(state.buildingId, items, state.selected);
      setState((p) => ({ ...p, result: res, step: 4, submitting: false }));
      toast.success(`${String(res.totalCreated)} transazioni importate`);
      if (res.balanceProposals && res.balanceProposals.length > 0) {
        setProposalsOpen(true);
      }
    } catch {
      setState((p) => ({ ...p, submitting: false }));
    }
  }, [items, state.selected, state.buildingId]);

  const reset = useCallback((): void => {
    ai.reset();
    setState(buildInitialState(initialBuildingId));
  }, [ai, initialBuildingId]);

  const canAdv = canAdvance(state, items, ai.status);

  return (
    <div className="space-y-6">
      <AiBody state={state} ai={ai} buildings={buildings} items={items} setState={setState} onReset={reset} />
      {state.step < 4 && (
        <AiNav
          state={state}
          canAdv={canAdv}
          onBack={() => {
            setState((p) => ({ ...p, step: (p.step - 1) as AiStep }));
          }}
          onNext={() => void advance()}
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
    </div>
  );
}
