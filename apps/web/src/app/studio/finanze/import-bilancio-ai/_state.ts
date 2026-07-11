'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { AiBalanceImportLine, UseAiBalanceImport } from '@/hooks/use-ai-balance-import';
import { api } from '@/lib/api-client';

export type WizardStep = 1 | 2 | 3 | 4;

export interface CreatedSheet {
  id: string;
  year: number;
  type: string;
  total: number;
  linesCount: number;
}

export interface BalanceSheetCreateResponse {
  id: string;
  year: number;
  type: string;
  total: string | number;
  lines: { id: string }[];
}

export interface WizardState {
  step: WizardStep;
  buildingId: string;
  file: File | null;
  lines: AiBalanceImportLine[];
  year: number;
  type: 'preventivo' | 'consuntivo';
  created: CreatedSheet | null;
}

export function buildInitial(buildingId: string): WizardState {
  return {
    step: 1,
    buildingId,
    file: null,
    lines: [],
    year: new Date().getFullYear(),
    type: 'preventivo',
    created: null,
  };
}

async function createBalanceSheet(state: WizardState): Promise<CreatedSheet> {
  const res = await api<BalanceSheetCreateResponse>('/balance-sheets', {
    method: 'POST',
    body: JSON.stringify({
      buildingId: state.buildingId,
      year: state.year,
      type: state.type,
      lines: state.lines.map((l) => ({ category: l.category, amount: l.amount, notes: l.notes ?? null })),
    }),
  });
  return {
    id: res.id,
    year: res.year,
    type: res.type,
    total: Number(res.total),
    linesCount: res.lines.length,
  };
}

function canAdvanceForStep(state: WizardState, aiStatus: string): boolean {
  if (state.step === 1) {
    return state.buildingId !== '' && state.file !== null;
  }
  if (state.step === 2) {
    return aiStatus === 'completed' && state.lines.length > 0;
  }
  if (state.step === 3) {
    return state.lines.length > 0;
  }
  return false;
}

export interface WizardController {
  state: WizardState;
  setState: React.Dispatch<React.SetStateAction<WizardState>>;
  canAdvance: boolean;
  submitting: boolean;
  onAdvance: () => void;
  onSubmit: () => Promise<void>;
  reset: () => void;
}

export function useWizard(initialBuilding: string, ai: UseAiBalanceImport): WizardController {
  const [state, setState] = useState<WizardState>(() => buildInitial(initialBuilding));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ai.status === 'completed' && ai.result?.parsed && state.lines.length === 0) {
      const parsed = ai.result.parsed;
      setState((p) => ({
        ...p,
        lines: parsed.lines,
        year: parsed.year || p.year,
        type: parsed.type,
      }));
    }
  }, [ai.status, ai.result, state.lines.length]);

  const onAdvance = useCallback((): void => {
    if (state.step === 1 && state.file) {
      setState((p) => ({ ...p, step: 2 }));
      void ai.start(state.file, state.buildingId);
    } else if (state.step === 2 && ai.status === 'completed') {
      setState((p) => ({ ...p, step: 3 }));
    }
  }, [state.step, state.file, state.buildingId, ai]);

  const onSubmit = useCallback(async (): Promise<void> => {
    setSubmitting(true);
    try {
      const created = await createBalanceSheet(state);
      setState((p) => ({ ...p, created, step: 4 }));
      toast.success('Bilancio creato');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Errore creazione bilancio');
    } finally {
      setSubmitting(false);
    }
  }, [state]);

  const reset = useCallback((): void => {
    ai.reset();
    setState(buildInitial(initialBuilding));
  }, [ai, initialBuilding]);

  return {
    state,
    setState,
    canAdvance: canAdvanceForStep(state, ai.status),
    submitting,
    onAdvance,
    onSubmit,
    reset,
  };
}
