'use client';

import { type ReactElement, useEffect, useState } from 'react';
import type { ExtractedInvoiceDto } from '@civicozero/shared';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import { NativeInput } from './_extract-form-shared';

interface SupplierOption {
  id: string;
  company: string;
}

interface PaginatedResponse<T> {
  data: T[];
}

export interface InvoiceFormState {
  number: string;
  issueDate: string;
  dueDate: string;
  amount: string;
  description: string;
  supplierMode: 'existing' | 'create';
  supplierId: string;
  supplierName: string;
  supplierVat: string;
  supplierTaxId: string;
}

export function buildInvoiceForm(d: ExtractedInvoiceDto): InvoiceFormState {
  return {
    number: d.number,
    issueDate: d.issueDate,
    dueDate: d.dueDate ?? '',
    amount: d.amount > 0 ? String(d.amount) : '',
    description: d.description ?? '',
    supplierMode: 'existing',
    supplierId: '',
    supplierName: d.supplierName,
    supplierVat: d.supplierVat ?? '',
    supplierTaxId: d.supplierTaxId ?? '',
  };
}

function useSupplierOptions(buildingId: string, hint: string): SupplierOption[] {
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  useEffect(() => {
    const q = hint.slice(0, 50);
    api<PaginatedResponse<SupplierOption>>(
      `/suppliers?buildingId=${buildingId}&search=${encodeURIComponent(q)}&limit=10`,
      { silent: true },
    )
      .then((r) => {
        setSuppliers(r.data);
      })
      .catch(() => {
        setSuppliers([]);
      });
  }, [buildingId, hint]);
  return suppliers;
}

function SupplierModeToggle({
  mode,
  setMode,
}: {
  mode: 'existing' | 'create';
  setMode: (m: 'existing' | 'create') => void;
}): ReactElement {
  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant={mode === 'existing' ? 'default' : 'outline'}
        onClick={() => {
          setMode('existing');
        }}
        className="flex-1"
      >
        Fornitore esistente
      </Button>
      <Button
        size="sm"
        variant={mode === 'create' ? 'default' : 'outline'}
        onClick={() => {
          setMode('create');
        }}
        className="flex-1"
      >
        Crea nuovo
      </Button>
    </div>
  );
}

function SupplierCreateBlock({
  form,
  update,
}: {
  form: InvoiceFormState;
  update: <K extends keyof InvoiceFormState>(k: K, v: InvoiceFormState[K]) => void;
}): ReactElement {
  return (
    <div className="space-y-2 p-3 rounded-lg bg-muted/30">
      <TextField
        label="Ragione sociale"
        id="sup-company"
        value={form.supplierName}
        onChange={(e) => {
          update('supplierName', e.target.value);
        }}
        required
      />
      <TextField
        label="Partita IVA"
        id="sup-vat"
        value={form.supplierVat}
        onChange={(e) => {
          update('supplierVat', e.target.value);
        }}
      />
      <TextField
        label="Codice Fiscale"
        id="sup-tax"
        value={form.supplierTaxId}
        onChange={(e) => {
          update('supplierTaxId', e.target.value);
        }}
      />
    </div>
  );
}

function InvoiceBasicFields({
  form,
  update,
}: {
  form: InvoiceFormState;
  update: <K extends keyof InvoiceFormState>(k: K, v: InvoiceFormState[K]) => void;
}): ReactElement {
  return (
    <>
      <TextField
        label="Numero fattura"
        id="ext-inv-number"
        value={form.number}
        onChange={(e) => {
          update('number', e.target.value);
        }}
        required
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <NativeInput
          label="Data emissione"
          id="ext-inv-issue"
          type="date"
          value={form.issueDate}
          onChange={(v) => {
            update('issueDate', v);
          }}
          required
        />
        <NativeInput
          label="Scadenza"
          id="ext-inv-due"
          type="date"
          value={form.dueDate}
          onChange={(v) => {
            update('dueDate', v);
          }}
        />
      </div>
      <TextField
        label="Importo (EUR)"
        id="ext-inv-amount"
        type="number"
        step="0.01"
        min={0}
        value={form.amount}
        onChange={(e) => {
          update('amount', e.target.value);
        }}
        required
      />
      <TextField
        label="Descrizione"
        id="ext-inv-desc"
        value={form.description}
        onChange={(e) => {
          update('description', e.target.value);
        }}
      />
    </>
  );
}

export function InvoiceFields({
  form,
  buildingId,
  update,
}: {
  form: InvoiceFormState;
  buildingId: string;
  update: <K extends keyof InvoiceFormState>(k: K, v: InvoiceFormState[K]) => void;
}): ReactElement {
  const suppliers = useSupplierOptions(buildingId, form.supplierName);
  return (
    <div className="space-y-3">
      <SupplierModeToggle
        mode={form.supplierMode}
        setMode={(m) => {
          update('supplierMode', m);
        }}
      />
      {form.supplierMode === 'existing' ? (
        <ComboSelect
          label="Fornitore"
          value={form.supplierId}
          onChange={(v) => {
            update('supplierId', v);
          }}
          options={suppliers.map((s) => ({ value: s.id, label: s.company }))}
          placeholder={form.supplierName ? `AI ha rilevato: ${form.supplierName}` : 'Cerca fornitore...'}
          searchable
          required
        />
      ) : (
        <SupplierCreateBlock form={form} update={update} />
      )}
      <InvoiceBasicFields form={form} update={update} />
    </div>
  );
}
