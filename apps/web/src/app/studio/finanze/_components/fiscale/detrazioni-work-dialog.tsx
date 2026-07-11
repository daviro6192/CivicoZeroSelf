'use client';

import { type ReactElement, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import { ALIQUOTA_OPTIONS } from './detrazioni-views';

interface WorkForm {
  description: string;
  aliquota: string;
  year: string;
  amount: string;
}

function WorkFormFields({
  form,
  onChange,
}: {
  form: WorkForm;
  onChange: (patch: Partial<WorkForm>) => void;
}): ReactElement {
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-xs text-muted-foreground">Descrizione</label>
        <Input
          value={form.description}
          placeholder="Es. rifacimento facciata"
          onChange={(e) => {
            onChange({ description: e.target.value });
          }}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ComboSelect
          label="Aliquota"
          value={form.aliquota}
          onChange={(v) => {
            onChange({ aliquota: v });
          }}
          options={ALIQUOTA_OPTIONS}
        />
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Anno</label>
          <Input
            type="number"
            value={form.year}
            onChange={(e) => {
              onChange({ year: e.target.value });
            }}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Bonifici parlanti</label>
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
      </div>
    </div>
  );
}

export function CreateWorkDialog({
  open,
  buildingId,
  onClose,
  onCreated,
}: {
  open: boolean;
  buildingId: string;
  onClose: () => void;
  onCreated: () => void;
}): ReactElement {
  const [form, setForm] = useState({
    description: '',
    aliquota: '50',
    year: String(new Date().getFullYear()),
    amount: '',
  });
  const [saving, setSaving] = useState(false);
  const parsed = Math.round((Number(form.amount) || 0) * 100) / 100;

  const submit = async (): Promise<void> => {
    setSaving(true);
    try {
      await api('/building-works', {
        method: 'POST',
        body: JSON.stringify({
          buildingId,
          description: form.description.trim(),
          aliquota: Number(form.aliquota),
          fiscalYear: Number(form.year),
          amountPaid: parsed,
        }),
      });
      toast.success('Lavoro registrato');
      setForm((prev) => ({ ...prev, description: '', amount: '' }));
      onCreated();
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
          <DialogTitle>Nuovo lavoro detraibile</DialogTitle>
        </DialogHeader>
        <WorkFormFields
          form={form}
          onChange={(patch) => {
            setForm((prev) => ({ ...prev, ...patch }));
          }}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button disabled={form.description.trim().length < 2 || parsed <= 0 || saving} onClick={() => void submit()}>
            Crea
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
