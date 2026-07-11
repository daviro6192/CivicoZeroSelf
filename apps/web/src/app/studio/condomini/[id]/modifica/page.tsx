'use client';

import { type ReactElement, type SyntheticEvent, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, User } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { CondominoEditForm, useUnitsForBuilding, type CondominoForm } from './_components';
import { isValidEmail, NAME_MIN } from '@/lib/validators';

function validateCondominoEdit(form: CondominoForm): string | null {
  if (form.firstName.trim().length < NAME_MIN) {
    return 'Inserisci il nome (minimo 2 caratteri)';
  }
  if (form.lastName.trim().length < NAME_MIN) {
    return 'Inserisci il cognome (minimo 2 caratteri)';
  }
  if (!isValidEmail(form.email.trim())) {
    return 'Inserisci una email valida';
  }
  if (!form.buildingId) {
    return 'Seleziona un immobile';
  }
  return null;
}

interface CondominoUnit {
  unitId: string;
  titolo: string;
  isMain?: boolean;
}

interface CondominoDetail {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  codiceFiscale?: string;
  dateOfBirth?: string;
  placeOfBirth?: string;
  residenza?: string;
  sharingMethod?: 'email' | 'cartaceo';
  buildingId: string;
  units?: CondominoUnit[];
  ibans?: { id: string; iban: string; label?: string }[];
}

function personalFields(
  c: CondominoDetail,
): Pick<
  CondominoForm,
  'firstName' | 'lastName' | 'email' | 'phone' | 'codiceFiscale' | 'dateOfBirth' | 'placeOfBirth' | 'residenza'
> {
  return {
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    phone: c.phone ?? '',
    codiceFiscale: c.codiceFiscale ?? '',
    dateOfBirth: c.dateOfBirth ?? '',
    placeOfBirth: c.placeOfBirth ?? '',
    residenza: c.residenza ?? '',
  };
}

function detailToForm(c: CondominoDetail): CondominoForm {
  const units = c.units ?? [];
  return {
    ...personalFields(c),
    sharingMethod: c.sharingMethod ?? 'email',
    buildingId: c.buildingId,
    unitIds: units.map((u) => u.unitId),
    mainUnitIds: units.filter((u) => u.isMain).map((u) => u.unitId),
    titolo: units[0]?.titolo ?? 'proprietario',
    ibans: (c.ibans ?? []).map((i) => ({ iban: i.iban, label: i.label })),
  };
}

function buildPayload(form: CondominoForm, originalEmail: string): Record<string, unknown> {
  const ibans = form.ibans
    .map((i) => ({ iban: i.iban.trim(), label: i.label?.trim() || undefined }))
    .filter((i) => i.iban.length > 0);
  const payload: Record<string, unknown> = {
    firstName: form.firstName,
    lastName: form.lastName,
    phone: form.phone || undefined,
    codiceFiscale: form.codiceFiscale || undefined,
    dateOfBirth: form.dateOfBirth || undefined,
    placeOfBirth: form.placeOfBirth || undefined,
    residenza: form.residenza || undefined,
    sharingMethod: form.sharingMethod,
    buildingId: form.buildingId,
    unitAssignments: form.unitIds.map((unitId) => ({
      unitId,
      titolo: form.titolo,
      isMain: form.mainUnitIds.includes(unitId) || undefined,
    })),
    ibans,
  };
  if (form.email.trim() !== originalEmail.trim()) {
    payload.email = form.email.trim();
  }
  return payload;
}

function useCondominoEdit(id: string): {
  form: CondominoForm;
  setForm: React.Dispatch<React.SetStateAction<CondominoForm>>;
  loading: boolean;
  notFound: boolean;
  originalEmail: string;
} {
  const empty: CondominoForm = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    codiceFiscale: '',
    dateOfBirth: '',
    placeOfBirth: '',
    residenza: '',
    sharingMethod: 'email',
    buildingId: '',
    unitIds: [],
    mainUnitIds: [],
    titolo: 'proprietario',
    ibans: [],
  };
  const [form, setForm] = useState(empty);
  const [originalEmail, setOriginalEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const detail = await api<CondominoDetail>(`/condomini/${id}`);
      setForm(detailToForm(detail));
      setOriginalEmail(detail.email);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);
  return { form, setForm, loading, notFound, originalEmail };
}

export default function CondominoEditPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { form, setForm, loading, notFound, originalEmail } = useCondominoEdit(id);
  const buildings = useBuildingOptions();
  const units = useUnitsForBuilding(form.buildingId);
  const [saving, setSaving] = useState(false);
  const [emailChangeConfirmed, setEmailChangeConfirmed] = useState(false);

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (field === 'email') {
        setEmailChangeConfirmed(false);
      }
    };
  }

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const error = validateCondominoEdit(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      await api(`/condomini/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(buildPayload(form, originalEmail)),
      });
      toast.success('Condomino aggiornato');
      router.push(`/studio/condomini/${id}`);
    } catch {
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (notFound) {
    return <EmptyState icon={User} title="Condomino non trovato" />;
  }

  return (
    <div>
      <PageHeader
        title="Modifica Condomino"
        breadcrumbs={[
          { label: 'Condomini', href: '/studio/condomini' },
          { label: `${form.firstName} ${form.lastName}`, href: `/studio/condomini/${id}` },
          { label: 'Modifica' },
        ]}
      />
      <CondominoEditForm
        form={form}
        setForm={setForm}
        buildings={buildings}
        units={units}
        currentCondominoId={id}
        onChange={handleChange}
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        onCancel={() => {
          router.push(`/studio/condomini/${id}`);
        }}
        saving={saving}
        originalEmail={originalEmail}
        emailChangeConfirmed={emailChangeConfirmed}
        onEmailChangeConfirmedChange={setEmailChangeConfirmed}
      />
    </div>
  );
}
