'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api-client';
import type { CommonPropertyResponseDto } from '@civicozero/shared/dto/finance';

interface PropertyForm {
  description: string;
  categoria: string;
  rendita: string;
  possessoPct: string;
  aliquota: string;
}

const EMPTY_FORM: PropertyForm = { description: '', categoria: '', rendita: '', possessoPct: '100', aliquota: '' };

function toForm(property: CommonPropertyResponseDto): PropertyForm {
  return {
    description: property.description,
    categoria: property.categoria,
    rendita: String(property.rendita),
    possessoPct: String(property.possessoPct),
    aliquota: String(property.aliquota),
  };
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}): ReactElement {
  return (
    <div>
      <label className="mb-1 block text-xs text-muted-foreground">{label}</label>
      <Input
        type="number"
        step="0.01"
        min="0"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      />
    </div>
  );
}

function formValid(form: PropertyForm): boolean {
  return (
    form.description.trim().length >= 2 &&
    form.categoria.trim().length > 0 &&
    Number(form.rendita) > 0 &&
    Number(form.possessoPct) > 0 &&
    Number(form.aliquota) > 0
  );
}

function PropertyFormFields({
  form,
  onChange,
}: {
  form: PropertyForm;
  onChange: (partial: Partial<PropertyForm>) => void;
}): ReactElement {
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-xs text-muted-foreground">Descrizione</label>
        <Input
          value={form.description}
          placeholder="Es. alloggio portineria"
          onChange={(e) => {
            onChange({ description: e.target.value });
          }}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Categoria catastale</label>
          <Input
            value={form.categoria}
            placeholder="Es. A/10"
            onChange={(e) => {
              onChange({ categoria: e.target.value });
            }}
          />
        </div>
        <NumberField
          label="Rendita catastale"
          value={form.rendita}
          onChange={(v) => {
            onChange({ rendita: v });
          }}
        />
        <NumberField
          label="Possesso %"
          value={form.possessoPct}
          onChange={(v) => {
            onChange({ possessoPct: v });
          }}
        />
        <NumberField
          label="Aliquota comunale (per mille)"
          value={form.aliquota}
          onChange={(v) => {
            onChange({ aliquota: v });
          }}
        />
      </div>
    </div>
  );
}

export function PropertyDialog({
  open,
  buildingId,
  property,
  onClose,
  onSaved,
}: {
  open: boolean;
  buildingId: string;
  property: CommonPropertyResponseDto | null;
  onClose: () => void;
  onSaved: () => void;
}): ReactElement {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(property ? toForm(property) : EMPTY_FORM);
    }
  }, [open, property]);

  const submit = async (): Promise<void> => {
    setSaving(true);
    const body = {
      description: form.description.trim(),
      categoria: form.categoria.trim(),
      rendita: Number(form.rendita),
      possessoPct: Number(form.possessoPct),
      aliquota: Number(form.aliquota),
    };
    try {
      if (property) {
        await api(`/imu/common-properties/${property.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await api('/imu/common-properties', { method: 'POST', body: JSON.stringify({ buildingId, ...body }) });
      }
      toast.success(property ? 'Parte comune aggiornata' : 'Parte comune registrata');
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
          <DialogTitle>{property ? 'Modifica parte comune' : 'Nuova parte comune censibile'}</DialogTitle>
        </DialogHeader>
        <PropertyFormFields
          form={form}
          onChange={(partial) => {
            setForm((prev) => ({ ...prev, ...partial }));
          }}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button disabled={!formValid(form) || saving} onClick={() => void submit()}>
            {property ? 'Salva' : 'Crea'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
