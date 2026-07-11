'use client';

import { type ReactElement } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ExtractedBalanceSheetDto, ExtractedBalanceSheetLineDto } from '@civicozero/shared';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';

export interface BalanceSheetFormState {
  year: string;
  type: 'preventivo' | 'consuntivo';
  lines: ExtractedBalanceSheetLineDto[];
}

export function buildBalanceSheetForm(d: ExtractedBalanceSheetDto): BalanceSheetFormState {
  return {
    year: d.year > 0 ? String(d.year) : String(new Date().getFullYear()),
    type: d.type,
    lines: d.lines.length > 0 ? d.lines : [{ category: '', amount: 0 }],
  };
}

function TypeToggle({
  type,
  setType,
}: {
  type: 'preventivo' | 'consuntivo';
  setType: (t: 'preventivo' | 'consuntivo') => void;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700">Tipo</label>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant={type === 'preventivo' ? 'default' : 'outline'}
          onClick={() => {
            setType('preventivo');
          }}
          className="flex-1"
        >
          Preventivo
        </Button>
        <Button
          size="sm"
          variant={type === 'consuntivo' ? 'default' : 'outline'}
          onClick={() => {
            setType('consuntivo');
          }}
          className="flex-1"
        >
          Consuntivo
        </Button>
      </div>
    </div>
  );
}

function LineRow({
  line,
  onUpdate,
  onRemove,
}: {
  line: ExtractedBalanceSheetLineDto;
  onUpdate: (patch: Partial<ExtractedBalanceSheetLineDto>) => void;
  onRemove: () => void;
}): ReactElement {
  return (
    <div className="flex gap-2 items-start">
      <input
        type="text"
        value={line.category}
        onChange={(e) => {
          onUpdate({ category: e.target.value });
        }}
        placeholder="Categoria"
        className="h-10 flex-1 rounded-xl border bg-white px-3 text-sm border-gray-200"
      />
      <input
        type="number"
        step="0.01"
        value={line.amount}
        onChange={(e) => {
          onUpdate({ amount: Number(e.target.value) });
        }}
        placeholder="Importo"
        className="h-10 w-24 sm:w-32 rounded-xl border bg-white px-3 text-sm border-gray-200"
      />
      <Button size="icon" variant="ghost" onClick={onRemove} aria-label="Rimuovi">
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}

export function BalanceSheetFields({
  form,
  update,
}: {
  form: BalanceSheetFormState;
  update: <K extends keyof BalanceSheetFormState>(k: K, v: BalanceSheetFormState[K]) => void;
}): ReactElement {
  const updateLine = (idx: number, patch: Partial<ExtractedBalanceSheetLineDto>): void => {
    update(
      'lines',
      form.lines.map((l, i) => (i === idx ? { category: l.category, amount: l.amount, notes: l.notes, ...patch } : l)),
    );
  };
  const removeLine = (idx: number): void => {
    update(
      'lines',
      form.lines.filter((_, i) => i !== idx),
    );
  };
  const addLine = (): void => {
    update('lines', [...form.lines, { category: '', amount: 0 }]);
  };
  const total = form.lines.reduce((s, l) => s + (l.amount || 0), 0);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextField
          label="Anno"
          id="ext-bs-year"
          type="number"
          value={form.year}
          onChange={(e) => {
            update('year', e.target.value);
          }}
          required
        />
        <TypeToggle
          type={form.type}
          setType={(t) => {
            update('type', t);
          }}
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-gray-700">Voci ({String(form.lines.length)})</label>
          <Button size="sm" variant="ghost" onClick={addLine}>
            <Plus className="h-3.5 w-3.5 mr-1" />
            Aggiungi
          </Button>
        </div>
        {form.lines.map((line, idx) => (
          <LineRow
            key={idx}
            line={line}
            onUpdate={(patch) => {
              updateLine(idx, patch);
            }}
            onRemove={() => {
              removeLine(idx);
            }}
          />
        ))}
      </div>
      <p className="text-sm font-medium text-right">
        Totale: <span className="font-mono">{total.toFixed(2)} EUR</span>
      </p>
    </div>
  );
}
