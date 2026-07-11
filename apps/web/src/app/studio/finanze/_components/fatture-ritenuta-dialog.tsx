'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import type { InvoiceResponseDto } from '@civicozero/shared/dto/invoices';
import { RITENUTA_OPTIONS } from '../../fornitori/nuovo/_fiscal-fields';

function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

interface RitenutaDialogProps {
  invoice: InvoiceResponseDto | null;
  onClose: () => void;
  onConfirmed: () => void;
}

function preview(invoice: InvoiceResponseDto, type: number): string {
  if (type === 0) {
    return 'Nessuna ritenuta: il netto a pagare coincide con il totale.';
  }
  if (!invoice.imponibile) {
    return 'Imponibile assente: impossibile calcolare la ritenuta.';
  }
  const amount = Math.round(invoice.imponibile * type) / 100;
  return `Ritenuta ${String(type)}% su ${fmtEUR(invoice.imponibile)} = ${fmtEUR(amount)} (netto a pagare ${fmtEUR(invoice.amount - amount)})`;
}

// Manual confirmation of the withholding rate on an acquired invoice (fase 7).
export function RitenutaDialog({ invoice, onClose, onConfirmed }: RitenutaDialogProps): ReactElement | null {
  const [type, setType] = useState('0');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (invoice) {
      setType(String(invoice.ritenutaType ?? 0));
    }
  }, [invoice]);

  if (!invoice) {
    return null;
  }
  const numericType = Number(type);
  const blocked = numericType !== 0 && !invoice.imponibile;

  const submit = async (): Promise<void> => {
    setSaving(true);
    try {
      await api(`/invoices/${invoice.id}/ritenuta`, {
        method: 'PATCH',
        body: JSON.stringify({ ritenutaType: numericType }),
      });
      toast.success('Ritenuta confermata');
      onConfirmed();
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
          <DialogTitle>Ritenuta fattura {invoice.number}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {invoice.supplierName} · totale {fmtEUR(invoice.amount)}
            {invoice.ritenutaAmount ? ` · ritenuta attuale ${fmtEUR(invoice.ritenutaAmount)}` : ''}
          </p>
          <ComboSelect label="Ritenuta d'acconto" value={type} onChange={setType} options={RITENUTA_OPTIONS} />
          <p className={`text-xs ${blocked ? 'text-destructive' : 'text-muted-foreground'}`}>
            {preview(invoice, numericType)}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button disabled={saving || blocked} onClick={() => void submit()}>
            Conferma
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
