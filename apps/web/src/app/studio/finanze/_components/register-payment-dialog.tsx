'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

interface PayTarget {
  id: string;
  condominoName: string;
  amount: number;
  paidAmount: number;
}

interface RegisterPaymentDialogProps {
  rate: PayTarget | null;
  onClose: () => void;
  onPaid: () => Promise<void>;
}

function PaymentFormFields({
  amount,
  remaining,
  paidDate,
  onAmount,
  onDate,
}: {
  amount: string;
  remaining: number;
  paidDate: string;
  onAmount: (v: string) => void;
  onDate: (v: string) => void;
}): ReactElement {
  return (
    <div className="space-y-4">
      <TextField
        label="Importo"
        type="number"
        id="pay-amount"
        value={amount}
        min="0.01"
        step="0.01"
        placeholder={`Max consigliato ${fmt(remaining)}`}
        onChange={(e) => {
          onAmount(e.target.value);
        }}
      />
      <FormField label="Data pagamento" htmlFor="pay-date">
        <DatePicker id="pay-date" value={paidDate} onChange={onDate} />
      </FormField>
    </div>
  );
}

async function postPayment(rateId: string, amount: number, paidDate: string): Promise<void> {
  await api(`/rates/${rateId}/pay`, {
    method: 'POST',
    body: JSON.stringify({ amount, paidDate }),
  });
}

export function RegisterPaymentDialog({ rate, onClose, onPaid }: RegisterPaymentDialogProps): ReactElement {
  const remaining = rate ? rate.amount - rate.paidAmount : 0;
  const [amount, setAmount] = useState('');
  const [paidDate, setPaidDate] = useState(todayIso());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (rate) {
      setAmount(remaining > 0 ? remaining.toFixed(2) : '');
      setPaidDate(todayIso());
    }
  }, [rate, remaining]);

  const parsedAmount = parseFloat(amount);
  const canSubmit = !submitting && rate !== null && !Number.isNaN(parsedAmount) && parsedAmount > 0;

  const handleSubmit = async (): Promise<void> => {
    if (!rate) {
      return;
    }
    setSubmitting(true);
    try {
      await postPayment(rate.id, parsedAmount, paidDate);
      toast.success('Pagamento registrato');
      await onPaid();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Errore registrazione pagamento');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={rate !== null}
      onOpenChange={(v) => {
        if (!v) {
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registra pagamento rata</DialogTitle>
          <DialogDescription>{rate ? `${rate.condominoName} — residuo ${fmt(remaining)}` : ''}</DialogDescription>
        </DialogHeader>
        <PaymentFormFields
          amount={amount}
          remaining={remaining}
          paidDate={paidDate}
          onAmount={setAmount}
          onDate={setPaidDate}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button
            onClick={() => {
              void handleSubmit();
            }}
            disabled={!canSubmit}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Registra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
