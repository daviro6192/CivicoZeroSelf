'use client';

import { type ReactElement, type SyntheticEvent, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import { BuildingFormFields } from '../../nuovo/_components';
import { FiscalConfigFields } from './_components/fiscal-config-fields';

interface BuildingDetail {
  name: string;
  address: string;
  city: string;
  cap: string;
  province?: string | null;
  country?: string;
  cf?: string;
  iban?: string;
  floors: number;
  unitsCount: number;
  elevator: boolean;
  heating: string;
  yearBuilt?: number;
  revisoreObbligatorio?: boolean;
  cciaaDepositDate?: string;
  cciaaDepositOutcome?: string;
  dedicatedAccountVerified?: boolean;
}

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
  revisoreObbligatorio: boolean;
  cciaaDepositDate: string;
  cciaaDepositOutcome: string;
  dedicatedAccountVerified: boolean;
}

function detailToForm(b: BuildingDetail): BuildingForm {
  return {
    name: b.name,
    address: b.address,
    city: b.city,
    cap: b.cap,
    province: b.province ?? '',
    cf: b.cf ?? '',
    iban: b.iban ?? '',
    floors: String(b.floors),
    units: String(b.unitsCount),
    elevator: b.elevator ? 'si' : 'no',
    heating: b.heating,
    yearBuilt: b.yearBuilt ? String(b.yearBuilt) : '',
    revisoreObbligatorio: b.revisoreObbligatorio ?? false,
    cciaaDepositDate: b.cciaaDepositDate ?? '',
    cciaaDepositOutcome: b.cciaaDepositOutcome ?? '',
    dedicatedAccountVerified: b.dedicatedAccountVerified ?? false,
  };
}

function validateEditForm(form: BuildingForm): string | null {
  if (!form.name.trim()) {
    return "Inserisci il nome dell'immobile";
  }
  if (!form.address.trim()) {
    return "Inserisci l'indirizzo";
  }
  if (!form.city.trim()) {
    return 'Inserisci la città';
  }
  if (!/^\d{5}$/.test(form.cap.trim())) {
    return 'Inserisci un CAP valido (5 cifre)';
  }
  return null;
}

function buildPayload(form: BuildingForm): Record<string, unknown> {
  return {
    name: form.name,
    address: form.address,
    city: form.city,
    cap: form.cap,
    province: form.province || undefined,
    country: 'IT',
    cf: form.cf || undefined,
    iban: form.iban || undefined,
    floors: Number(form.floors),
    elevator: form.elevator === 'si',
    heating: form.heating,
    yearBuilt: form.yearBuilt ? Number(form.yearBuilt) : undefined,
    cciaaDepositDate: form.cciaaDepositDate || null,
    cciaaDepositOutcome: form.cciaaDepositOutcome || null,
    dedicatedAccountVerified: form.dedicatedAccountVerified,
  };
}

function useBuildingEdit(id: string): {
  form: BuildingForm;
  setForm: React.Dispatch<React.SetStateAction<BuildingForm>>;
  loading: boolean;
  notFound: boolean;
} {
  const empty: BuildingForm = {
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
    revisoreObbligatorio: false,
    cciaaDepositDate: '',
    cciaaDepositOutcome: '',
    dedicatedAccountVerified: false,
  };
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setForm(detailToForm(await api<BuildingDetail>(`/buildings/${id}`)));
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  return { form, setForm, loading, notFound };
}

interface EditHandlersArgs {
  id: string;
  form: BuildingForm;
  setForm: React.Dispatch<React.SetStateAction<BuildingForm>>;
  router: ReturnType<typeof useRouter>;
  setSaving: (v: boolean) => void;
}

function useEditHandlers({ id, form, setForm, router, setSaving }: EditHandlersArgs): {
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSelectChange: (field: string, value: string) => void;
  handleSubmit: (e: SyntheticEvent<HTMLFormElement>) => Promise<void>;
} {
  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }
  function handleSelectChange(field: string, value: string): void {
    setForm((prev) => ({ ...prev, [field]: value }));
  }
  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const error = validateEditForm(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      await api(`/buildings/${id}`, { method: 'PATCH', body: JSON.stringify(buildPayload(form)) });
      toast.success('Immobile aggiornato');
      router.push(`/studio/immobili/${id}`);
    } catch {
    } finally {
      setSaving(false);
    }
  }
  return { handleChange, handleSelectChange, handleSubmit };
}

export default function BuildingEditPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { form, setForm, loading, notFound } = useBuildingEdit(id);
  const [saving, setSaving] = useState(false);
  const { handleChange, handleSelectChange, handleSubmit } = useEditHandlers({
    id,
    form,
    setForm,
    router,
    setSaving,
  });

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (notFound) {
    return <EmptyState icon={Building2} title="Immobile non trovato" />;
  }

  return (
    <div>
      <PageHeader
        title="Modifica Immobile"
        breadcrumbs={[
          { label: 'Immobili', href: '/studio/immobili' },
          { label: form.name, href: `/studio/immobili/${id}` },
          { label: 'Modifica' },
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
            <BuildingFormFields
              form={form}
              onChange={handleChange}
              onSelectChange={handleSelectChange}
              showUnitsCount={false}
            />
            <FiscalConfigFields
              values={form}
              onOutcomeChange={handleChange('cciaaDepositOutcome')}
              onDateChange={(value) => {
                handleSelectChange('cciaaDepositDate', value);
              }}
              onVerifiedChange={(checked) => {
                setForm((prev) => ({ ...prev, dedicatedAccountVerified: checked }));
              }}
            />
            <div className="flex items-center gap-3 pt-4">
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvataggio...' : 'Salva Modifiche'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  router.push(`/studio/immobili/${id}`);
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
