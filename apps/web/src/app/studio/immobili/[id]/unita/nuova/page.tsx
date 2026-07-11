'use client';

import { type ReactElement, type SyntheticEvent, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { UnitFormFields, type UnitFormState } from '../_components';

function buildPayload(form: UnitFormState): Record<string, unknown> {
  return {
    floor: Number(form.floor),
    number: form.number,
    type: form.type,
    sqm: Number(form.sqm),
    millesimi: Number(form.millesimi),
    foglio: form.foglio || undefined,
    particella: form.particella || undefined,
    subalterno: form.subalterno || undefined,
    categoriaCatastale: form.categoriaCatastale || undefined,
    renditaCatastale: form.renditaCatastale ? Number(form.renditaCatastale) : undefined,
    occupantsCount: form.occupantsCount ? Number(form.occupantsCount) : undefined,
  };
}

const EMPTY_FORM: UnitFormState = {
  floor: '',
  number: '',
  type: '',
  sqm: '',
  millesimi: '',
  foglio: '',
  particella: '',
  subalterno: '',
  categoriaCatastale: '',
  renditaCatastale: '',
  occupantsCount: '',
};

export default function NewUnitPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const buildingId = params.id as string;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }

  async function handleSubmit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    if (!form.type) {
      toast.error('Seleziona il tipo di unità');
      return;
    }
    if (!form.floor || !form.number || !form.sqm || !form.millesimi) {
      toast.error('Compila tutti i campi obbligatori');
      return;
    }
    setSaving(true);
    try {
      await api(`/units?buildingId=${buildingId}`, { method: 'POST', body: JSON.stringify(buildPayload(form)) });
      toast.success('Unità creata con successo');
      router.push(`/studio/immobili/${buildingId}`);
    } catch {
      // listener globale gestisce
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Nuova Unità"
        breadcrumbs={[
          { label: 'Immobili', href: '/studio/immobili' },
          { label: 'Dettaglio', href: `/studio/immobili/${buildingId}` },
          { label: 'Nuova Unità' },
        ]}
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
            <UnitFormFields form={form} onChange={handleChange} setForm={setForm} />
            <div className="flex items-center gap-3 pt-4">
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvataggio...' : 'Crea Unità'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  router.push(`/studio/immobili/${buildingId}`);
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
