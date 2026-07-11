'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import type { AccountResponseDto } from '@civicozero/shared/dto/finance';

const PAYMENT_CODES = ['1.02', '1.01'];

interface SpesaManualeDialogProps {
  open: boolean;
  buildingId: string;
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  date: string;
  description: string;
  accountId: string;
  amount: string;
  paymentAccountId: string;
}

function initialForm(): FormState {
  return {
    date: new Date().toISOString().slice(0, 10),
    description: '',
    accountId: '',
    amount: '',
    paymentAccountId: '',
  };
}

function parsedAmount(form: FormState): number {
  return Math.round((Number(form.amount) || 0) * 100) / 100;
}

function isValid(form: FormState): boolean {
  return Boolean(form.date && form.description.trim().length >= 2 && form.accountId && parsedAmount(form) > 0);
}

function useDialogAccounts(open: boolean, buildingId: string): AccountResponseDto[] {
  const [accounts, setAccounts] = useState<AccountResponseDto[]>([]);
  useEffect(() => {
    if (!open || !buildingId) {
      return;
    }
    api<AccountResponseDto[]>(`/accounting/accounts?buildingId=${buildingId}`)
      .then(setAccounts)
      .catch(() => {});
  }, [open, buildingId]);
  return accounts;
}

function toOptions(accounts: AccountResponseDto[]): { value: string; label: string }[] {
  return accounts.map((account) => ({ value: account.id, label: `${account.code} ${account.name}` }));
}

function SpesaFormFields({
  form,
  accounts,
  onChange,
}: {
  form: FormState;
  accounts: AccountResponseDto[];
  onChange: (patch: Partial<FormState>) => void;
}): ReactElement {
  const expenseOptions = accounts.filter((account) => account.type === 'expense' && account.childrenCount === 0);
  const paymentOptions = accounts.filter((account) => PAYMENT_CODES.includes(account.code));
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-xs text-muted-foreground">Data</label>
        <DatePicker
          value={form.date}
          onChange={(v) => {
            onChange({ date: v });
          }}
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-muted-foreground">Descrizione</label>
        <Input
          value={form.description}
          placeholder="Es. rimborso spese portineria"
          onChange={(e) => {
            onChange({ description: e.target.value });
          }}
        />
      </div>
      <ComboSelect
        label="Mastro di spesa"
        value={form.accountId}
        onChange={(v) => {
          onChange({ accountId: v });
        }}
        options={toOptions(expenseOptions)}
        searchable
        placeholder="Seleziona mastro"
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Importo</label>
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.amount}
            onChange={(e) => {
              onChange({ amount: e.target.value });
            }}
          />
        </div>
        <ComboSelect
          label="Pagata da"
          value={form.paymentAccountId}
          onChange={(v) => {
            onChange({ paymentAccountId: v });
          }}
          options={toOptions(paymentOptions)}
        />
      </div>
      {paymentOptions.length === 0 && (
        <p className="text-xs text-destructive">
          Piano dei conti non configurato: crea prima il piano dei conti del condominio.
        </p>
      )}
    </div>
  );
}

// Manual expense without invoice or bank movement: expense in dare, banca/cassa in avere.
export function SpesaManualeDialog({ open, buildingId, onClose, onSaved }: SpesaManualeDialogProps): ReactElement {
  const accounts = useDialogAccounts(open, buildingId);
  const [form, setForm] = useState(initialForm());
  const [saving, setSaving] = useState(false);
  const paymentAccountId =
    form.paymentAccountId || (accounts.find((account) => PAYMENT_CODES.includes(account.code))?.id ?? '');
  const resolved = { ...form, paymentAccountId };

  const submit = async (): Promise<void> => {
    setSaving(true);
    try {
      const amount = parsedAmount(form);
      await api('/accounting/journal', {
        method: 'POST',
        body: JSON.stringify({
          buildingId,
          date: form.date,
          description: form.description.trim(),
          lines: [
            { accountId: form.accountId, debit: amount },
            { accountId: paymentAccountId, credit: amount },
          ],
        }),
      });
      toast.success('Spesa registrata in prima nota');
      setForm(initialForm());
      onSaved();
      onClose();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registra spesa manuale</DialogTitle>
        </DialogHeader>
        <SpesaFormFields
          form={resolved}
          accounts={accounts}
          onChange={(patch) => {
            setForm((p) => ({ ...p, ...patch }));
          }}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button disabled={!isValid(form) || !paymentAccountId || saving} onClick={() => void submit()}>
            Registra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
