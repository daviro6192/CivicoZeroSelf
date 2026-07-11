'use client';

import { type ReactElement, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import type { AdminCouponCreateDto } from '@civicozero/shared/dto/admin';
import type { PlanResponseDto } from '@civicozero/shared/dto/plans';
import { CodeField, DiscountFields, DurationFields, LimitsFields, ProductRestrictions } from './_coupon-form-fields';

interface FormState {
  code: string;
  type: 'percent' | 'amount';
  value: string;
  duration: 'once' | 'forever' | 'repeating';
  durationInMonths: string;
  productIds: string[];
  maxRedemptions: string;
  expiresAt: string;
  firstTimeOnly: boolean;
}

const INITIAL_FORM: FormState = {
  code: '',
  type: 'percent',
  value: '',
  duration: 'once',
  durationInMonths: '',
  productIds: [],
  maxRedemptions: '',
  expiresAt: '',
  firstTimeOnly: false,
};

function buildDto(form: FormState): AdminCouponCreateDto {
  const value = Number(form.value);
  return {
    code: form.code,
    type: form.type,
    value: form.type === 'amount' ? Math.round(value * 100) : value,
    duration: form.duration,
    ...(form.type === 'amount' ? { currency: 'eur' } : {}),
    ...(form.duration === 'repeating' && form.durationInMonths
      ? { durationInMonths: Number(form.durationInMonths) }
      : {}),
    ...(form.productIds.length ? { productIds: form.productIds } : {}),
    ...(form.maxRedemptions ? { maxRedemptions: Number(form.maxRedemptions) } : {}),
    ...(form.expiresAt ? { expiresAt: new Date(form.expiresAt).toISOString() } : {}),
    ...(form.firstTimeOnly ? { firstTimeOnly: true } : {}),
  };
}

function validateForm(form: FormState): string | null {
  if (!form.code || !form.value) {
    return 'Codice e valore sono obbligatori';
  }
  const value = Number(form.value);
  if (!Number.isFinite(value) || value <= 0) {
    return 'Valore non valido';
  }
  return null;
}

interface Props {
  plans: PlanResponseDto[];
  onCreated: () => void;
}

export function CreateCouponDialog({ plans, onCreated }: Props): ReactElement {
  const [form, setForm] = useState(INITIAL_FORM);
  const [busy, setBusy] = useState(false);

  function update<K extends keyof FormState>(key: K, val: FormState[K]): void {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function toggleProduct(id: string): void {
    setForm((f) => ({
      ...f,
      productIds: f.productIds.includes(id) ? f.productIds.filter((p) => p !== id) : [...f.productIds, id],
    }));
  }

  async function submit(): Promise<void> {
    const err = validateForm(form);
    if (err) {
      toast.error(err);
      return;
    }
    setBusy(true);
    try {
      await api('/admin/coupons', { method: 'POST', body: JSON.stringify(buildDto(form)) });
      toast.success(`Codice ${form.code.toUpperCase()} creato`);
      setForm(INITIAL_FORM);
      onCreated();
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle>Nuovo codice sconto</DialogTitle>
      </DialogHeader>
      <FormBody form={form} update={update} toggleProduct={toggleProduct} plans={plans} />
      <DialogFooter>
        <Button
          variant="outline"
          onClick={() => {
            setForm(INITIAL_FORM);
          }}
          disabled={busy}
        >
          Reset
        </Button>
        <Button onClick={() => void submit()} disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
          Crea codice
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function FormBody({
  form,
  update,
  toggleProduct,
  plans,
}: {
  form: FormState;
  update: <K extends keyof FormState>(key: K, val: FormState[K]) => void;
  toggleProduct: (id: string) => void;
  plans: PlanResponseDto[];
}): ReactElement {
  return (
    <div className="space-y-4 py-2">
      <CodeField
        value={form.code}
        onChange={(v) => {
          update('code', v);
        }}
      />
      <DiscountFields
        type={form.type}
        value={form.value}
        onTypeChange={(v) => {
          update('type', v);
        }}
        onValueChange={(v) => {
          update('value', v);
        }}
      />
      <DurationFields
        duration={form.duration}
        months={form.durationInMonths}
        onDurationChange={(v) => {
          update('duration', v);
        }}
        onMonthsChange={(v) => {
          update('durationInMonths', v);
        }}
      />
      <ProductRestrictions plans={plans} selected={form.productIds} onToggle={toggleProduct} />
      <LimitsFields
        maxRedemptions={form.maxRedemptions}
        expiresAt={form.expiresAt}
        onMaxChange={(v) => {
          update('maxRedemptions', v);
        }}
        onExpiresChange={(v) => {
          update('expiresAt', v);
        }}
      />
      <label className="flex items-center gap-2">
        <Checkbox
          checked={form.firstTimeOnly}
          onCheckedChange={(v) => {
            update('firstTimeOnly', Boolean(v));
          }}
        />
        <span className="text-sm">Solo per nuovi clienti (prima transazione)</span>
      </label>
    </div>
  );
}
