'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import {
  type Line,
  type SupplierOption,
  YearTypeFields,
  LinesEditor,
  SuggestionsRow,
  Total,
} from './balance-sheet-form-fields';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

function useSuppliers(buildingId: string): SupplierOption[] {
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  useEffect(() => {
    if (!buildingId) {
      setSuppliers([]);
      return;
    }
    api<PaginatedResponse<SupplierOption>>(`/suppliers?buildingId=${buildingId}&limit=100`)
      .then((res) => {
        setSuppliers(res.data);
      })
      .catch(() => {
        setSuppliers([]);
      });
  }, [buildingId]);
  return suppliers;
}

interface Props {
  buildingId: string;
  defaultYear: number;
  defaultType?: 'preventivo' | 'consuntivo';
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: () => void;
}

interface FormApi {
  state: { year: string; type: 'preventivo' | 'consuntivo'; lines: Line[]; busy: boolean };
  setYear: (v: string) => void;
  setType: (v: 'preventivo' | 'consuntivo') => void;
  setLines: (next: Line[]) => void;
  updateLine: (i: number, patch: Partial<Line>) => void;
  addLine: () => void;
  removeLine: (i: number) => void;
  reset: () => void;
  setBusy: (v: boolean) => void;
}

function useFormState(defaultYear: number, defaultType: 'preventivo' | 'consuntivo'): FormApi {
  const [year, setYear] = useState(String(defaultYear));
  const [type, setType] = useState<'preventivo' | 'consuntivo'>(defaultType);
  const [lines, setLines] = useState([{ category: '', amount: '' } as Line]);
  const [busy, setBusy] = useState(false);
  const updateLine = (i: number, patch: Partial<Line>): void => {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  };
  const addLine = (): void => {
    setLines((prev) => [...prev, { category: '', amount: '' }]);
  };
  const removeLine = (i: number): void => {
    setLines((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)));
  };
  const reset = (): void => {
    setYear(String(defaultYear));
    setType(defaultType);
    setLines([{ category: '', amount: '' }]);
  };
  return {
    state: { year, type, lines, busy },
    setYear,
    setType,
    setLines,
    updateLine,
    addLine,
    removeLine,
    reset,
    setBusy,
  };
}

export function BalanceSheetCreateDialog({
  buildingId,
  defaultYear,
  defaultType = 'preventivo',
  open,
  onOpenChange,
  onCreated,
}: Props): ReactElement {
  const f = useFormState(defaultYear, defaultType);
  const { state } = f;
  const suppliers = useSuppliers(buildingId);

  async function submit(): Promise<void> {
    const cleaned = state.lines
      .map((l) => ({
        category: l.category.trim().toLowerCase(),
        amount: parseFloat(l.amount),
        supplierId: l.supplierId,
      }))
      .filter((l) => l.category && Number.isFinite(l.amount) && l.amount > 0);
    if (cleaned.length === 0) {
      toast.error('Aggiungi almeno una voce con categoria e importo');
      return;
    }
    f.setBusy(true);
    try {
      await api('/balance-sheets', {
        method: 'POST',
        body: JSON.stringify({ buildingId, year: parseInt(state.year, 10), type: state.type, lines: cleaned }),
      });
      toast.success(`${state.type === 'preventivo' ? 'Preventivo' : 'Consuntivo'} ${state.year} creato`);
      f.reset();
      onOpenChange(false);
      onCreated();
    } finally {
      f.setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) {
          f.reset();
        }
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuovo bilancio</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <YearTypeFields year={state.year} type={state.type} onYearChange={f.setYear} onTypeChange={f.setType} />
          <LinesEditor
            lines={state.lines}
            suppliers={suppliers}
            onUpdate={f.updateLine}
            onRemove={f.removeLine}
            onAdd={f.addLine}
          />
          <SuggestionsRow lines={state.lines} setLines={f.setLines} />
          <Total lines={state.lines} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={f.reset} disabled={state.busy}>
            Reset
          </Button>
          <Button onClick={() => void submit()} disabled={state.busy}>
            {state.busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            Crea bilancio
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
