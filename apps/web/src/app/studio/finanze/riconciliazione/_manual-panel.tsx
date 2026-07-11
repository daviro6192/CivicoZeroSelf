'use client';

import { type ReactElement, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ComboSelect } from '@/components/ui/combo-select';
import type {
  ReconciliationMovementDto,
  UnmatchedInvoiceDto,
  OpenRateDto,
  ConfirmMatchLineDto,
} from '@civicozero/shared/dto/finance';
import { fmtEUR, QUICK_EXPENSE_OPTIONS, QUICK_INCOME_OPTIONS } from './_lib';

interface ManualPanelProps {
  item: ReconciliationMovementDto;
  invoices: UnmatchedInvoiceDto[];
  rates: OpenRateDto[];
  confirming: boolean;
  onConfirm: (matches: ConfirmMatchLineDto[]) => void;
}

interface DocOption {
  key: string;
  label: string;
  residual: number;
  line: (amount: number) => ConfirmMatchLineDto;
}

function buildOptions(
  item: ReconciliationMovementDto,
  invoices: UnmatchedInvoiceDto[],
  rates: OpenRateDto[],
): DocOption[] {
  if (item.movement.sign === 'uscita') {
    return invoices.map((invoice) => ({
      key: invoice.id,
      label: `Fattura ${invoice.number} - ${invoice.supplierName} (${fmtEUR(invoice.residual)})`,
      residual: invoice.residual,
      line: (amount) => ({ invoiceId: invoice.id, amount }),
    }));
  }
  return rates.map((rate) => ({
    key: rate.id,
    label: `${rate.label} (${fmtEUR(rate.residual)})`,
    residual: rate.residual,
    line: (amount) => ({ rateId: rate.id, amount }),
  }));
}

interface Allocations {
  lines: { option: DocOption; amount: number }[];
  remaining: number;
}

function allocate(options: DocOption[], selected: Set<string>, movementAmount: number): Allocations {
  const lines: { option: DocOption; amount: number }[] = [];
  let remaining = movementAmount;
  for (const option of options) {
    if (!selected.has(option.key) || remaining <= 0) {
      continue;
    }
    const amount = Math.min(option.residual, remaining);
    lines.push({ option, amount: Math.round(amount * 100) / 100 });
    remaining = Math.round((remaining - amount) * 100) / 100;
  }
  return { lines, remaining };
}

function QuickEntryRow({
  sign,
  amount,
  confirming,
  onConfirm,
}: {
  sign: string;
  amount: number;
  confirming: boolean;
  onConfirm: (matches: ConfirmMatchLineDto[]) => void;
}): ReactElement {
  const [quickAccount, setQuickAccount] = useState('');
  const quickOptions = sign === 'uscita' ? QUICK_EXPENSE_OPTIONS : QUICK_INCOME_OPTIONS;
  return (
    <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <ComboSelect
          label="Scrittura rapida su mastro"
          value={quickAccount}
          onChange={setQuickAccount}
          options={quickOptions}
          placeholder="Seleziona mastro"
        />
      </div>
      <Button
        size="sm"
        variant="outline"
        disabled={!quickAccount || confirming}
        onClick={() => {
          onConfirm([{ accountCode: quickAccount, amount }]);
        }}
      >
        Registra su mastro
      </Button>
    </div>
  );
}

// Manual selection: pick documents, allocations are greedy up to the movement amount.
export function ManualMatchPanel({ item, invoices, rates, confirming, onConfirm }: ManualPanelProps): ReactElement {
  const [selected, setSelected] = useState(new Set<string>());
  const options = useMemo(() => buildOptions(item, invoices, rates), [item, invoices, rates]);
  const movementAmount = item.movement.amount;
  const allocations = useMemo(() => allocate(options, selected, movementAmount), [options, selected, movementAmount]);

  const toggle = (key: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const covered = allocations.remaining <= 0.005 && allocations.lines.length > 0;

  return (
    <div className="space-y-3 border-t pt-3">
      <p className="text-xs font-medium text-muted-foreground">
        Selezione manuale ({item.movement.sign === 'uscita' ? 'fatture aperte' : 'rate aperte'})
      </p>
      <div className="max-h-48 space-y-1 overflow-y-auto">
        {options.map((option) => (
          <label key={option.key} className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={selected.has(option.key)}
              onCheckedChange={() => {
                toggle(option.key);
              }}
            />
            <span className="min-w-0 truncate">{option.label}</span>
          </label>
        ))}
        {options.length === 0 && <p className="text-xs text-muted-foreground">Nessun documento aperto</p>}
      </div>
      {allocations.lines.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Allocati {fmtEUR(movementAmount - allocations.remaining)} su {fmtEUR(movementAmount)}
          {allocations.remaining > 0.005 && ` · restano ${fmtEUR(allocations.remaining)}`}
        </p>
      )}
      <Button
        size="sm"
        disabled={!covered || confirming}
        onClick={() => {
          onConfirm(allocations.lines.map(({ option, amount }) => option.line(amount)));
        }}
      >
        Conferma selezione
      </Button>
      <QuickEntryRow sign={item.movement.sign} amount={movementAmount} confirming={confirming} onConfirm={onConfirm} />
    </div>
  );
}
