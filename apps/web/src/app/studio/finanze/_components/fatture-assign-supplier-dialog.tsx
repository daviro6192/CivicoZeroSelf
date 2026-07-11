'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import type { InvoiceResponseDto } from '@civicozero/shared/dto/invoices';
import { EXPENSE_ACCOUNT_OPTIONS, RITENUTA_OPTIONS } from '../../fornitori/nuovo/_fiscal-fields';

interface SupplierOption {
  id: string;
  company: string;
}

interface AssignSupplierDialogProps {
  invoice: InvoiceResponseDto | null;
  suppliers: SupplierOption[];
  onClose: () => void;
  onAssigned: () => void;
}

function NewSupplierFields({
  company,
  setCompany,
  ritenuta,
  setRitenuta,
  mastro,
  setMastro,
}: {
  company: string;
  setCompany: (v: string) => void;
  ritenuta: string;
  setRitenuta: (v: string) => void;
  mastro: string;
  setMastro: (v: string) => void;
}): ReactElement {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="assign-company">Ragione sociale</Label>
        <Input
          id="assign-company"
          value={company}
          onChange={(e) => {
            setCompany(e.target.value);
          }}
          maxLength={150}
        />
      </div>
      <ComboSelect
        label="Ritenuta d'acconto predefinita"
        value={ritenuta}
        onChange={setRitenuta}
        options={RITENUTA_OPTIONS}
      />
      <ComboSelect
        label="Mastro di spesa predefinito"
        value={mastro}
        onChange={setMastro}
        options={EXPENSE_ACCOUNT_OPTIONS}
      />
    </div>
  );
}

type AssignMode = 'existing' | 'new';

function ModeSwitch({ mode, setMode }: { mode: AssignMode; setMode: (m: AssignMode) => void }): ReactElement {
  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant={mode === 'new' ? 'default' : 'outline'}
        onClick={() => {
          setMode('new');
        }}
      >
        Nuovo fornitore
      </Button>
      <Button
        size="sm"
        variant={mode === 'existing' ? 'default' : 'outline'}
        onClick={() => {
          setMode('existing');
        }}
      >
        Fornitore esistente
      </Button>
    </div>
  );
}

interface AssignFormState {
  mode: AssignMode;
  supplierId: string;
  company: string;
  ritenuta: string;
  mastro: string;
}

function validateAssign(form: AssignFormState): string | null {
  if (form.mode === 'existing' && !form.supplierId) {
    return 'Seleziona un fornitore';
  }
  if (form.mode === 'new' && form.company.trim().length < 2) {
    return 'Inserisci la ragione sociale';
  }
  return null;
}

function buildAssignBody(form: AssignFormState): Record<string, unknown> {
  if (form.mode === 'existing') {
    return { supplierId: form.supplierId };
  }
  return {
    supplierCreate: {
      company: form.company.trim(),
      ritenutaType: Number(form.ritenuta) || 0,
      defaultExpenseAccountCode: form.mastro || undefined,
    },
  };
}

export function AssignSupplierDialog({
  invoice,
  suppliers,
  onClose,
  onAssigned,
}: AssignSupplierDialogProps): ReactElement {
  const [form, setForm] = useState<AssignFormState>({
    mode: 'new',
    supplierId: '',
    company: '',
    ritenuta: '0',
    mastro: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (invoice) {
      setForm({
        mode: 'new',
        supplierId: '',
        company: invoice.supplierName,
        ritenuta: String(invoice.ritenutaType ?? 0),
        mastro: '',
      });
    }
  }, [invoice]);

  const handleAssign = async (): Promise<void> => {
    if (!invoice) {
      return;
    }
    const error = validateAssign(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      await api(`/invoices/${invoice.id}/assign-supplier`, {
        method: 'POST',
        body: JSON.stringify(buildAssignBody(form)),
      });
      toast.success('Fornitore censito e fattura sbloccata');
      onAssigned();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const set = (patch: Partial<AssignFormState>): void => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  return (
    <Dialog
      open={invoice !== null}
      onOpenChange={(v) => {
        if (!v) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Censisci fornitore</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Fattura {invoice?.number} di <span className="font-medium">{invoice?.supplierName}</span>
          {invoice?.supplierPiva && ` · P.IVA ${invoice.supplierPiva}`}
        </p>
        <AssignFormFields form={form} set={set} suppliers={suppliers} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Annulla
          </Button>
          <Button onClick={() => void handleAssign()} disabled={saving}>
            {saving ? 'Salvataggio...' : 'Censisci e sblocca'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AssignFormFields({
  form,
  set,
  suppliers,
}: {
  form: AssignFormState;
  set: (patch: Partial<AssignFormState>) => void;
  suppliers: SupplierOption[];
}): ReactElement {
  return (
    <>
      <ModeSwitch
        mode={form.mode}
        setMode={(mode) => {
          set({ mode });
        }}
      />
      {form.mode === 'existing' ? (
        <ComboSelect
          label="Fornitore"
          value={form.supplierId}
          onChange={(supplierId) => {
            set({ supplierId });
          }}
          options={suppliers.map((s) => ({ value: s.id, label: s.company }))}
          searchable
          placeholder="Seleziona fornitore"
        />
      ) : (
        <NewSupplierFields
          company={form.company}
          setCompany={(company) => {
            set({ company });
          }}
          ritenuta={form.ritenuta}
          setRitenuta={(ritenuta) => {
            set({ ritenuta });
          }}
          mastro={form.mastro}
          setMastro={(mastro) => {
            set({ mastro });
          }}
        />
      )}
    </>
  );
}
