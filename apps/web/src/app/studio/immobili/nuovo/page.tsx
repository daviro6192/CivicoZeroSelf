'use client';

import { type ReactElement, type SyntheticEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { api, ApiClientError } from '@/lib/api-client';
import { toast } from 'sonner';
import { BuildingFormFields } from './_components';

interface BuildingForm {
  name: string;
  address: string;
  city: string;
  cap: string;
  province: string;
  cf: string;
  iban: string;
  floors: string;
  units: string;
  elevator: string;
  heating: string;
  yearBuilt: string;
}

async function submitBuilding(form: BuildingForm): Promise<void> {
  await api('/buildings', {
    method: 'POST',
    body: JSON.stringify({
      name: form.name,
      address: form.address,
      city: form.city,
      cap: form.cap,
      province: form.province || undefined,
      country: 'IT',
      cf: form.cf || undefined,
      iban: form.iban || undefined,
      floors: Number(form.floors),
      unitsCount: Number(form.units),
      elevator: form.elevator === 'si',
      heating: form.heating,
      yearBuilt: form.yearBuilt ? Number(form.yearBuilt) : undefined,
    }),
  });
}

function validateAnagrafica(form: BuildingForm, errors: Record<string, string>): void {
  if (!form.name.trim()) {
    errors.name = "Inserisci il nome dell'immobile";
  }
  if (!form.address.trim()) {
    errors.address = "Inserisci l'indirizzo";
  }
  if (!form.city.trim()) {
    errors.city = 'Inserisci la città';
  }
  if (!/^\d{5}$/.test(form.cap.trim())) {
    errors.cap = 'Inserisci un CAP valido (5 cifre)';
  }
}

function validateCaratteristiche(form: BuildingForm, errors: Record<string, string>): void {
  if (!form.floors.trim() || Number(form.floors) < 1) {
    errors.floors = 'Almeno 1 piano';
  }
  if (!form.units.trim() || Number(form.units) < 1) {
    errors.units = 'Almeno 1 unità';
  }
  if (form.elevator !== 'si' && form.elevator !== 'no') {
    errors.elevator = "Seleziona se è presente l'ascensore";
  }
  if (form.heating !== 'centralizzato' && form.heating !== 'autonomo') {
    errors.heating = 'Seleziona il riscaldamento';
  }
}

function validateBuildingForm(form: BuildingForm): Record<string, string> {
  const errors: Record<string, string> = {};
  validateAnagrafica(form, errors);
  validateCaratteristiche(form, errors);
  return errors;
}

function isPlanLimit(err: unknown): boolean {
  return err instanceof ApiClientError && err.code === 'PLAN_LIMIT_REACHED';
}

function makeBuildingSubmit(
  form: BuildingForm,
  setSaving: (v: boolean) => void,
  setErrors: (e: Record<string, string>) => void,
  router: ReturnType<typeof useRouter>,
): (e: SyntheticEvent<HTMLFormElement>) => Promise<void> {
  return async (e) => {
    e.preventDefault();
    const errors = validateBuildingForm(form);
    if (Object.keys(errors).length > 0) {
      setErrors(errors);
      toast.error('Correggi gli errori evidenziati nel form');
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await submitBuilding(form);
      toast.success('Immobile creato con successo');
      router.push('/studio/immobili');
    } catch (err: unknown) {
      if (isPlanLimit(err)) {
        router.push('/studio/upgrade?reason=buildings-limit');
      }
    } finally {
      setSaving(false);
    }
  };
}

export default function BuildingCreatePage(): ReactElement {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: '',
    address: '',
    city: '',
    cap: '',
    province: '',
    cf: '',
    iban: '',
    floors: '',
    units: '',
    elevator: '',
    heating: '',
    yearBuilt: '',
  });

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }

  function handleSelectChange(field: string, value: string): void {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  const handleSubmit = makeBuildingSubmit(form, setSaving, setErrors, router);

  return (
    <div>
      <PageHeader
        title="Nuovo Immobile"
        breadcrumbs={[{ label: 'Immobili', href: '/studio/immobili' }, { label: 'Nuovo Immobile' }]}
      />

      <Card className="max-w-2xl mx-auto">
        <CardContent className="pt-6">
          <form
            noValidate
            onSubmit={(e) => {
              void handleSubmit(e);
            }}
            className="space-y-8"
          >
            <BuildingFormFields
              form={form}
              onChange={handleChange}
              onSelectChange={handleSelectChange}
              errors={errors}
            />

            <div className="flex items-center gap-3 pt-4">
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvataggio...' : 'Crea Immobile'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  router.push('/studio/immobili');
                }}
              >
                Annulla
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
