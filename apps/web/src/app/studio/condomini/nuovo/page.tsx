'use client';

import { type ReactElement, type SyntheticEvent, useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { PersonalFields, BuildingAssignment, InviteCheckbox, FormActions } from './_components';
import { IbanListEditor } from '@/components/shared/iban-list-editor';
import { isValidEmail, NAME_MIN } from '@/lib/validators';

interface FormState {
  name: string;
  surname: string;
  email: string;
  phone: string;
  cf: string;
  buildingId: string;
  unitId: string;
  role: string;
  sendInvite: boolean;
  ibans: { iban: string; label?: string }[];
}

interface BuildingOption {
  id: string;
  name: string;
}

interface UnitOption {
  id: string;
  buildingId: string;
  floor: number;
  number: string;
  type: string;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

function validateCondominoForm(form: FormState): string | null {
  if (form.name.trim().length < NAME_MIN) {
    return 'Inserisci il nome (minimo 2 caratteri)';
  }
  if (form.surname.trim().length < NAME_MIN) {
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

async function submitCondomino(form: FormState, router: ReturnType<typeof useRouter>): Promise<void> {
  const ibans = form.ibans
    .map((i) => ({ iban: i.iban.trim(), label: i.label?.trim() || undefined }))
    .filter((i) => i.iban.length > 0);
  await api('/condomini', {
    method: 'POST',
    body: JSON.stringify({
      firstName: form.name,
      lastName: form.surname,
      email: form.email,
      phone: form.phone || undefined,
      codiceFiscale: form.cf || undefined,
      buildingId: form.buildingId,
      unitId: form.unitId || undefined,
      titolo: form.role || undefined,
      sendInvite: form.sendInvite,
      ibans: ibans.length > 0 ? ibans : undefined,
    }),
  });
  toast.success('Condomino creato con successo');
  router.push('/studio/condomini');
}

interface CondominoFormState {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  buildings: BuildingOption[];
  units: UnitOption[];
  saving: boolean;
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSubmit: (e: SyntheticEvent) => Promise<void>;
}

function useCondominoForm(): CondominoFormState {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [saving, setSaving] = useState(false);
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [form, setForm] = useState<FormState>({
    name: '',
    surname: '',
    email: '',
    phone: '',
    cf: '',
    buildingId: searchParams.get('buildingId') ?? '',
    unitId: '',
    role: '',
    sendInvite: true,
    ibans: [],
  });

  const queryBuildingId = searchParams.get('buildingId') ?? '';
  const loadBuildings = useCallback(async () => {
    try {
      const res = await api<PaginatedResponse<BuildingOption>>('/buildings?limit=100');
      let list = res.data;
      if (queryBuildingId && !list.some((b) => b.id === queryBuildingId)) {
        try {
          const single = await api<BuildingOption>(`/buildings/${queryBuildingId}`);
          list = [single, ...list];
        } catch {}
      }
      setBuildings(list);
    } catch {
      if (queryBuildingId) {
        try {
          const single = await api<BuildingOption>(`/buildings/${queryBuildingId}`);
          setBuildings([single]);
        } catch {}
      }
    }
  }, [queryBuildingId]);

  const loadUnits = useCallback(async () => {
    if (!form.buildingId) {
      setUnits([]);
      return;
    }
    try {
      const res = await api<PaginatedResponse<UnitOption>>(`/units?buildingId=${form.buildingId}&limit=100`);
      setUnits(res.data);
    } catch {}
  }, [form.buildingId]);

  useEffect(() => {
    void loadBuildings();
  }, [loadBuildings]);
  useEffect(() => {
    void loadUnits();
  }, [loadUnits]);

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e): void => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }

  async function handleSubmit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const error = validateCondominoForm(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      await submitCondomino(form, router);
    } catch {
    } finally {
      setSaving(false);
    }
  }

  return { form, setForm, buildings, units, saving, handleChange, handleSubmit };
}

export default function CondominoCreatePage(): ReactElement {
  return (
    <Suspense>
      <CondominoCreateContent />
    </Suspense>
  );
}

function CondominoCreateContent(): ReactElement {
  const router = useRouter();
  const { form, setForm, buildings, units, saving, handleChange, handleSubmit } = useCondominoForm();

  return (
    <div>
      <PageHeader
        title="Nuovo Condomino"
        breadcrumbs={[{ label: 'Condomini', href: '/studio/condomini' }, { label: 'Nuovo Condomino' }]}
      />
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Dati Anagrafici</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              noValidate
              onSubmit={(e) => {
                void handleSubmit(e);
              }}
              className="space-y-6"
            >
              <PersonalFields form={form} onChange={handleChange} />
              <ComboSelect
                label="Ruolo"
                value={form.role}
                onChange={(v) => {
                  setForm((p) => ({ ...p, role: v }));
                }}
                options={[
                  { value: 'proprietario', label: 'Proprietario' },
                  { value: 'comproprietario', label: 'Comproprietario' },
                  { value: 'nudo_proprietario', label: 'Nudo proprietario' },
                  { value: 'usufruttuario', label: 'Usufruttuario' },
                  { value: 'affittuario', label: 'Affittuario' },
                  { value: 'comodatario', label: 'Comodatario' },
                ]}
                placeholder="Seleziona ruolo"
              />
              <BuildingAssignment form={form} setForm={setForm} buildings={buildings} units={units} />
              <IbanListEditor
                values={form.ibans}
                onChange={(next) => {
                  setForm((p) => ({ ...p, ibans: next }));
                }}
                helperText="Aggiungi gli IBAN del condomino per facilitare la riconciliazione automatica dei pagamenti."
              />
              <InviteCheckbox
                checked={form.sendInvite}
                onChange={(v) => {
                  setForm((p) => ({ ...p, sendInvite: v }));
                }}
              />
              <FormActions
                sendInvite={form.sendInvite}
                saving={saving}
                onCancel={() => {
                  router.push('/studio/condomini');
                }}
              />
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
