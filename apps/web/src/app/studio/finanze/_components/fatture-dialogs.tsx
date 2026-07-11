'use client';

import { type ReactElement, useState, useEffect } from 'react';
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
import { DatePicker } from '@/components/ui/date-picker';
import { api } from '@/lib/api-client';

interface SupplierOption {
  id: string;
  company: string;
}

export function DateInput({
  label,
  id,
  value,
  onChange,
  required,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-destructive-500 ml-0.5">*</span>}
      </label>
      <DatePicker id={id} value={value} onChange={onChange} />
    </div>
  );
}

interface CreateInvoiceForm {
  number: string;
  issueDate: string;
  dueDate: string;
  amount: string;
  supplierId: string;
  description: string;
}

function emptyForm(): CreateInvoiceForm {
  return {
    number: '',
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    amount: '',
    supplierId: '',
    description: '',
  };
}

async function submitCreate(buildingId: string, form: CreateInvoiceForm): Promise<boolean> {
  if (!form.number || !form.issueDate || !form.amount || !form.supplierId) {
    toast.error('Compila i campi obbligatori');
    return false;
  }
  try {
    await api('/invoices', {
      method: 'POST',
      body: JSON.stringify({
        number: form.number,
        issueDate: form.issueDate,
        dueDate: form.dueDate || undefined,
        amount: Number(form.amount),
        supplierId: form.supplierId,
        buildingId,
        description: form.description || undefined,
      }),
    });
    toast.success('Fattura creata');
    return true;
  } catch {
    return false;
  }
}

interface CreateDialogProps {
  open: boolean;
  onClose: () => void;
  buildingId: string;
  suppliers: SupplierOption[];
  onCreated: () => void;
}

export function CreateInvoiceDialog(p: CreateDialogProps): ReactElement {
  const [form, setForm] = useState<CreateInvoiceForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (p.open) {
      setForm(emptyForm());
    }
  }, [p.open]);

  const update = <K extends keyof CreateInvoiceForm>(key: K, value: CreateInvoiceForm[K]): void => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (): Promise<void> => {
    setSaving(true);
    const ok = await submitCreate(p.buildingId, form);
    setSaving(false);
    if (ok) {
      p.onCreated();
    }
  };

  return (
    <Dialog
      open={p.open}
      onOpenChange={(o) => {
        if (!o) {
          p.onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuova fattura</DialogTitle>
          <DialogDescription>Inserisci i dati della fattura ricevuta dal fornitore.</DialogDescription>
        </DialogHeader>
        <CreateInvoiceFields form={form} update={update} suppliers={p.suppliers} />
        <DialogFooter>
          <Button variant="outline" onClick={p.onClose} disabled={saving}>
            Annulla
          </Button>
          <Button
            onClick={() => {
              void handleSubmit();
            }}
            disabled={saving}
          >
            {saving ? 'Creazione...' : 'Crea fattura'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CreateInvoiceFields({
  form,
  update,
  suppliers,
}: {
  form: CreateInvoiceForm;
  update: <K extends keyof CreateInvoiceForm>(key: K, value: CreateInvoiceForm[K]) => void;
  suppliers: SupplierOption[];
}): ReactElement {
  return (
    <div className="space-y-3">
      <TextField
        label="Numero fattura"
        id="inv-number"
        value={form.number}
        onChange={(e) => {
          update('number', e.target.value);
        }}
        placeholder="Es. INV-2026-001"
        required
      />
      <div className="grid grid-cols-2 gap-3">
        <DateInput
          label="Data emissione"
          id="inv-issue"
          value={form.issueDate}
          onChange={(v) => {
            update('issueDate', v);
          }}
          required
        />
        <DateInput
          label="Scadenza"
          id="inv-due"
          value={form.dueDate}
          onChange={(v) => {
            update('dueDate', v);
          }}
        />
      </div>
      <TextField
        label="Importo (€)"
        id="inv-amount"
        type="number"
        step="0.01"
        min={0}
        value={form.amount}
        onChange={(e) => {
          update('amount', e.target.value);
        }}
        required
      />
      <ComboSelect
        label="Fornitore"
        value={form.supplierId}
        onChange={(v) => {
          update('supplierId', v);
        }}
        options={suppliers.map((s) => ({ value: s.id, label: s.company }))}
        placeholder="Seleziona fornitore"
        required
        searchable
      />
      <TextField
        label="Descrizione (opzionale)"
        id="inv-desc"
        value={form.description}
        onChange={(e) => {
          update('description', e.target.value);
        }}
      />
    </div>
  );
}

export { MarkPaidDialog } from './fatture-mark-paid';
