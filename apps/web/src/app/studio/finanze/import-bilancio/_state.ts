'use client';

import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import type { BalanceSheetResponseDto, BalanceSheetType, CreateBalanceSheetDto } from '@civicozero/shared';
import { parseBalanceSheetFile, type ParsedRow, type SupplierLookup } from './_lib';

export interface State {
  buildingId: string;
  year: string;
  type: BalanceSheetType;
  rows: ParsedRow[];
  result: BalanceSheetResponseDto | null;
  submitting: boolean;
}

const INITIAL_STATE: State = {
  buildingId: '',
  year: String(new Date().getFullYear()),
  type: 'preventivo',
  rows: [],
  result: null,
  submitting: false,
};

export interface UseImportApi {
  state: State;
  setBuildingId: (v: string) => void;
  setYear: (v: string) => void;
  setType: (v: BalanceSheetType) => void;
  loadFile: (file: File | null) => Promise<void>;
  submit: () => Promise<void>;
  reset: () => void;
}

export function useImport(suppliers: SupplierLookup[]): UseImportApi {
  const [state, setState] = useState(INITIAL_STATE);

  async function loadFile(file: File | null): Promise<void> {
    if (!file) {
      setState((s) => ({ ...s, rows: [] }));
      return;
    }
    try {
      const rows = await parseBalanceSheetFile(file, suppliers);
      setState((s) => ({ ...s, rows }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Errore parsing file');
    }
  }

  async function submit(): Promise<void> {
    if (!state.buildingId || state.rows.length === 0) {
      toast.error('Seleziona immobile e carica un file');
      return;
    }
    if (state.rows.some((r) => r.errors.length > 0)) {
      toast.error('Risolvi gli errori nel file prima di importare');
      return;
    }
    setState((s) => ({ ...s, submitting: true }));
    try {
      const payload: CreateBalanceSheetDto = {
        buildingId: state.buildingId,
        year: Number(state.year),
        type: state.type,
        lines: state.rows.map((r) => r.line),
      };
      const result = await api<BalanceSheetResponseDto>('/balance-sheets', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState((s) => ({ ...s, result, submitting: false }));
      toast.success(`Bilancio ${result.type} ${String(result.year)} creato`);
    } catch (err) {
      setState((s) => ({ ...s, submitting: false }));
      toast.error(err instanceof Error ? err.message : 'Errore durante l importazione');
    }
  }

  const setBuildingId = useCallback((v: string): void => {
    setState((s) => ({ ...s, buildingId: v }));
  }, []);
  const setYear = useCallback((v: string): void => {
    setState((s) => ({ ...s, year: v }));
  }, []);
  const setType = useCallback((v: BalanceSheetType): void => {
    setState((s) => ({ ...s, type: v }));
  }, []);
  const reset = useCallback((): void => {
    setState(INITIAL_STATE);
  }, []);

  return { state, setBuildingId, setYear, setType, loadFile, submit, reset };
}
