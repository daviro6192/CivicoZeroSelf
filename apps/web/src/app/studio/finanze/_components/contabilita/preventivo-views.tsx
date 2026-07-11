'use client';

import { type ReactElement, useState } from 'react';
import { toast } from 'sonner';
import { Copy, X } from 'lucide-react';
import * as XLSX from '@e965/xlsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import type { AccountResponseDto } from '@civicozero/shared/dto/finance';

export interface LineDraft {
  accountId: string;
  code: string;
  name: string;
  amount: string;
}

export function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

export function yearOptions(): { value: string; label: string }[] {
  const current = new Date().getFullYear();
  const years: { value: string; label: string }[] = [];
  for (let y = current + 2; y >= current - 3; y--) {
    years.push({ value: String(y), label: String(y) });
  }
  return years;
}

export function draftTotal(lines: LineDraft[]): number {
  return Math.round(lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0) * 100) / 100;
}

export function exportExcel(fiscalYear: number, lines: LineDraft[]): void {
  const rows = [
    ['Codice', 'Voce', 'Importo'],
    ...lines.map((line) => [line.code, line.name, Number(line.amount) || 0]),
    ['', 'Totale', draftTotal(lines)],
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), `Preventivo ${String(fiscalYear)}`);
  XLSX.writeFile(wb, `preventivo-${String(fiscalYear)}.xlsx`);
}

export function CreateBudgetCard({
  fiscalYear,
  buildingId,
  onCreated,
}: {
  fiscalYear: string;
  buildingId: string;
  onCreated: () => void;
}): ReactElement {
  const [variation, setVariation] = useState('0');
  const [creating, setCreating] = useState(false);
  const sourceYear = Number(fiscalYear) - 1;

  const create = async (): Promise<void> => {
    setCreating(true);
    try {
      await api('/budgets/copy-from-consuntivo', {
        method: 'POST',
        body: JSON.stringify({
          buildingId,
          fiscalYear: Number(fiscalYear),
          sourceFiscalYear: sourceYear,
          variationPct: Number(variation) || 0,
        }),
      });
      toast.success('Preventivo creato dal consuntivo');
      onCreated();
    } catch {
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Nessun preventivo per il {fiscalYear}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full sm:w-40">
          <label className="mb-1 block text-xs text-muted-foreground">Variazione % sul consuntivo</label>
          <Input
            type="number"
            step="0.1"
            value={variation}
            onChange={(e) => {
              setVariation(e.target.value);
            }}
          />
        </div>
        <Button size="sm" disabled={creating} onClick={() => void create()}>
          <Copy className="mr-2 h-4 w-4" />
          Crea da consuntivo {String(sourceYear)}
        </Button>
      </CardContent>
    </Card>
  );
}

export function LineRow({
  line,
  readOnly,
  onAmount,
  onRemove,
}: {
  line: LineDraft;
  readOnly: boolean;
  onAmount: (value: string) => void;
  onRemove: () => void;
}): ReactElement {
  return (
    <div className="flex items-center gap-2 py-1.5">
      <span className="min-w-0 flex-1 truncate text-sm">
        <span className="font-mono text-xs text-muted-foreground">{line.code}</span> {line.name}
      </span>
      {readOnly ? (
        <span className="shrink-0 text-sm tabular-nums">{fmt(Number(line.amount) || 0)}</span>
      ) : (
        <>
          <Input
            type="number"
            step="0.01"
            min="0"
            className="w-28 text-right sm:w-32"
            value={line.amount}
            onChange={(e) => {
              onAmount(e.target.value);
            }}
          />
          <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={onRemove}>
            <X className="h-4 w-4" />
          </Button>
        </>
      )}
    </div>
  );
}

export function AddLineRow({
  accounts,
  lines,
  onAdd,
}: {
  accounts: AccountResponseDto[];
  lines: LineDraft[];
  onAdd: (account: AccountResponseDto) => void;
}): ReactElement | null {
  const used = new Set(lines.map((line) => line.accountId));
  const available = accounts.filter(
    (account) => account.type === 'expense' && account.childrenCount === 0 && !used.has(account.id),
  );
  if (available.length === 0) {
    return null;
  }
  return (
    <div className="border-t pt-3">
      <ComboSelect
        label="Aggiungi voce"
        value=""
        onChange={(id) => {
          const account = available.find((a) => a.id === id);
          if (account) {
            onAdd(account);
          }
        }}
        options={available.map((account) => ({ value: account.id, label: `${account.code} ${account.name}` }))}
        searchable
        placeholder="Seleziona mastro di spesa"
      />
    </div>
  );
}
