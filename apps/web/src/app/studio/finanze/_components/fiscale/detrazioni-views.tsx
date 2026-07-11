'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import type { WorkDeductionsResponseDto } from '@civicozero/shared/dto/finance';

export function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

export const ALIQUOTA_OPTIONS = [
  { value: '50', label: '50% (ristrutturazione)' },
  { value: '36', label: '36%' },
];

interface UnitOption {
  id: string;
  number: string;
}

export function useUnits(buildingId: string, enabled: boolean): UnitOption[] {
  const [units, setUnits] = useState<UnitOption[]>([]);
  useEffect(() => {
    if (!buildingId || !enabled) {
      return;
    }
    api<{ data: UnitOption[] }>(`/units?buildingId=${buildingId}&limit=200`)
      .then((r) => {
        setUnits(r.data);
      })
      .catch(() => {});
  }, [buildingId, enabled]);
  return units;
}

export function DeductionRows({ report }: { report: WorkDeductionsResponseDto }): ReactElement {
  return (
    <div className="divide-y border-t pt-2 text-sm">
      {report.rows.map((row) => (
        <div key={row.unitId} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
          <span className="min-w-0 flex-1 truncate">
            Unità {row.unitNumber} · {row.condominoName || 'senza intestatario'}
            <span className="block text-xs text-muted-foreground">
              Quota {fmtEUR(row.quotaTeorica)} · versato {fmtEUR(row.versato)}
            </span>
          </span>
          <span className="flex items-center gap-2">
            {row.moroso && <Badge variant="destructive">Moroso</Badge>}
            <span className="tabular-nums">{fmtEUR(row.detrazione)}</span>
          </span>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm font-semibold">
        <span>Totale detrazioni ({report.aliquota}%)</span>
        <span className="tabular-nums">{fmtEUR(report.totalDetrazioni)}</span>
      </div>
    </div>
  );
}

interface PaymentDialogProps {
  workId: string | null;
  buildingId: string;
  onClose: () => void;
  onSaved: () => void;
}

export function PaymentDialog({ workId, buildingId, onClose, onSaved }: PaymentDialogProps): ReactElement | null {
  const units = useUnits(buildingId, Boolean(workId));
  const [unitId, setUnitId] = useState('');
  const [amount, setAmount] = useState('');
  const [paidDate, setPaidDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  if (!workId) {
    return null;
  }
  const parsed = Math.round((Number(amount) || 0) * 100) / 100;

  const submit = async (): Promise<void> => {
    setSaving(true);
    try {
      await api(`/building-works/${workId}/payments`, {
        method: 'POST',
        body: JSON.stringify({ unitId, amount: parsed, paidDate }),
      });
      toast.success('Versamento registrato');
      onSaved();
      onClose();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registra versamento straordinario</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <ComboSelect
            label="Unità"
            value={unitId}
            onChange={setUnitId}
            options={units.map((unit) => ({ value: unit.id, label: `Unità ${unit.number}` }))}
            searchable
            placeholder="Seleziona unità"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Importo</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Data versamento</label>
              <DatePicker value={paidDate} onChange={setPaidDate} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button disabled={!unitId || parsed <= 0 || saving} onClick={() => void submit()}>
            Registra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
