'use client';

import { type ReactElement, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TextField } from '@/components/ui/text-field';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import type { InvoiceResponseDto } from '@civicozero/shared/dto/invoices';
import { DateInput } from './fatture-dialogs';

function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

async function submitMarkPaid(invoiceId: string, paidAt: string, method: string, note: string): Promise<boolean> {
  try {
    await api(`/invoices/${invoiceId}/mark-paid`, {
      method: 'POST',
      body: JSON.stringify({ paidAt, paymentMethod: method, paymentNote: note || undefined }),
    });
    toast.success('Fattura segnata come pagata, movimento uscita creato');
    return true;
  } catch {
    return false;
  }
}

export function MarkPaidDialog({
  invoice,
  onClose,
  onMarked,
}: {
  invoice: InvoiceResponseDto;
  onClose: () => void;
  onMarked: () => void;
}): ReactElement {
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState('bonifico');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (): Promise<void> => {
    setSaving(true);
    const ok = await submitMarkPaid(invoice.id, paidAt, method, note);
    setSaving(false);
    if (ok) {
      onMarked();
    }
  };

  return (
    <Dialog
      open={true}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Segna come pagata</DialogTitle>
          <DialogDescription>
            Verra creato un movimento uscita di {fmtEUR(invoice.amount)} per fornitore &quot;{invoice.supplierName}
            &quot;.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <DateInput label="Data pagamento" id="paid-date" value={paidAt} onChange={setPaidAt} required />
          <ComboSelect
            label="Metodo"
            value={method}
            onChange={setMethod}
            options={[
              { value: 'bonifico', label: 'Bonifico' },
              { value: 'contanti', label: 'Contanti' },
              { value: 'assegno', label: 'Assegno' },
              { value: 'rid', label: 'RID / addebito' },
              { value: 'altro', label: 'Altro' },
            ]}
          />
          <TextField
            label="Nota (opzionale)"
            id="paid-note"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Annulla
          </Button>
          <Button
            onClick={() => {
              void handleSubmit();
            }}
            disabled={saving}
          >
            {saving ? 'Salvataggio...' : 'Conferma pagamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
