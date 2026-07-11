'use client';

import { type ReactElement } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

export interface SupplierOption {
  id: string;
  company: string;
}

const SUGGESTED_CATEGORIES = [
  'pulizie',
  'manutenzioni',
  'ascensore',
  'energia elettrica',
  'acqua',
  'riscaldamento',
  'amministrazione',
  'assicurazione',
  'giardinaggio',
  'fondo riserva',
];

export interface Line {
  category: string;
  amount: string;
  supplierId?: string;
}

function years(): number[] {
  const now = new Date().getFullYear();
  return [now - 1, now, now + 1];
}

export function YearTypeFields({
  year,
  type,
  onYearChange,
  onTypeChange,
}: {
  year: string;
  type: 'preventivo' | 'consuntivo';
  onYearChange: (v: string) => void;
  onTypeChange: (v: 'preventivo' | 'consuntivo') => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label>Anno</Label>
        <Select value={year} onValueChange={onYearChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years().map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Tipo</Label>
        <Select
          value={type}
          onValueChange={(v) => {
            onTypeChange(v as 'preventivo' | 'consuntivo');
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="preventivo">Preventivo</SelectItem>
            <SelectItem value="consuntivo">Consuntivo</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function LineRow({
  line,
  index,
  suppliers,
  disableRemove,
  onUpdate,
  onRemove,
}: {
  line: Line;
  index: number;
  suppliers: SupplierOption[];
  disableRemove: boolean;
  onUpdate: (i: number, patch: Partial<Line>) => void;
  onRemove: (i: number) => void;
}): ReactElement {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-2 p-2 rounded-md border bg-background sm:border-0 sm:bg-transparent sm:p-0">
      <Input
        placeholder="Categoria (es. pulizie)"
        value={line.category}
        onChange={(e) => {
          onUpdate(index, { category: e.target.value });
        }}
        className="flex-1"
      />
      <div className="flex gap-2 items-center">
        <Input
          type="number"
          min="0"
          step="0.01"
          placeholder="Importo €"
          value={line.amount}
          onChange={(e) => {
            onUpdate(index, { amount: e.target.value });
          }}
          className="flex-1 sm:w-32 tabular-nums"
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 w-9 p-0 shrink-0"
          onClick={() => {
            onRemove(index);
          }}
          disabled={disableRemove}
          aria-label="Rimuovi voce"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      {suppliers.length > 0 && (
        <ComboSelect
          value={line.supplierId ?? ''}
          onChange={(v) => {
            onUpdate(index, { supplierId: v || undefined });
          }}
          options={[
            { value: '', label: 'Nessun fornitore' },
            ...suppliers.map((s) => ({ value: s.id, label: s.company })),
          ]}
          searchable
          placeholder="Fornitore (opzionale)"
          className="sm:w-56"
        />
      )}
    </div>
  );
}

export function LinesEditor({
  lines,
  suppliers,
  onUpdate,
  onRemove,
  onAdd,
}: {
  lines: Line[];
  suppliers?: SupplierOption[];
  onUpdate: (i: number, patch: Partial<Line>) => void;
  onRemove: (i: number) => void;
  onAdd: () => void;
}): ReactElement {
  const supplierList = suppliers ?? [];
  return (
    <div className="space-y-2">
      <Label>Voci di spesa</Label>
      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
        {lines.map((line, i) => (
          <LineRow
            key={i}
            line={line}
            index={i}
            suppliers={supplierList}
            disableRemove={lines.length === 1}
            onUpdate={onUpdate}
            onRemove={onRemove}
          />
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onAdd}>
        <Plus className="h-4 w-4 mr-1" /> Aggiungi voce
      </Button>
    </div>
  );
}

export function SuggestionsRow({ lines, setLines }: { lines: Line[]; setLines: (next: Line[]) => void }): ReactElement {
  const used = new Set(lines.map((l) => l.category.trim().toLowerCase()));
  const available = SUGGESTED_CATEGORIES.filter((c) => !used.has(c));
  if (available.length === 0) {
    return <></>;
  }
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground font-normal">Suggerimenti</Label>
      <div className="flex flex-wrap gap-1.5">
        {available.map((c) => (
          <button
            key={c}
            type="button"
            className="px-2 py-1 text-xs rounded-md border bg-background hover:bg-muted"
            onClick={() => {
              const empty = lines.findIndex((l) => !l.category && !l.amount);
              if (empty >= 0) {
                setLines(lines.map((l, i) => (i === empty ? { ...l, category: c } : l)));
              } else {
                setLines([...lines, { category: c, amount: '' }]);
              }
            }}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Total({ lines }: { lines: Line[] }): ReactElement {
  const total = lines.reduce((sum, l) => {
    const n = parseFloat(l.amount);
    return sum + (Number.isFinite(n) ? n : 0);
  }, 0);
  return (
    <div className="flex items-center justify-between border-t pt-3">
      <span className="text-sm text-muted-foreground">Totale</span>
      <span className="text-lg font-semibold tabular-nums">
        {new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(total)}
      </span>
    </div>
  );
}
