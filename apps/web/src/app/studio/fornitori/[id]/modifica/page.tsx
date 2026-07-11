'use client';

import { type ReactElement, type SyntheticEvent, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import { SupplierForm } from '../../nuovo/_components';
import { EMPTY_FISCAL_VALUES, fiscalPayload, type SupplierFiscalValues } from '../../nuovo/_fiscal-fields';
import { isValidEmail, isValidPiva, isValidPhone, isValidIban } from '@/lib/validators';

function validateSupplierEditForm(form: {
  company: string;
  contact: string;
  email: string;
  phone: string;
  piva: string;
  iban: string;
  category: string;
}): string | null {
  if (form.company.trim().length < 2) {
    return 'Inserisci la ragione sociale (minimo 2 caratteri)';
  }
  if (form.contact.trim().length < 2) {
    return 'Inserisci il referente (minimo 2 caratteri)';
  }
  if (!isValidEmail(form.email.trim())) {
    return 'Inserisci una email valida';
  }
  if (!isValidPhone(form.phone.trim())) {
    return 'Inserisci un numero di telefono valido';
  }
  if (!isValidPiva(form.piva.trim())) {
    return 'Inserisci una partita IVA valida (11 cifre)';
  }
  if (form.iban && !isValidIban(form.iban.replace(/\s/g, '').toUpperCase())) {
    return 'IBAN non valido';
  }
  if (!form.category) {
    return 'Seleziona una categoria';
  }
  return null;
}

interface SupplierDetail {
  company: string;
  contact: string;
  email: string;
  phone: string;
  piva: string;
  iban?: string;
  address?: string;
  category: string;
  codiceFiscale?: string;
  regimeFiscale?: string;
  ritenutaType?: number;
  codiceDestinatario?: string;
  pec?: string;
  defaultExpenseAccountCode?: string;
  buildings?: { id: string; name: string }[];
}

interface SupplierFormState extends SupplierFiscalValues {
  company: string;
  contact: string;
  email: string;
  phone: string;
  piva: string;
  iban: string;
  address: string;
  category: string;
  buildingIds: string[];
}

function fiscalFromDetail(s: SupplierDetail): SupplierFiscalValues {
  return {
    codiceFiscale: s.codiceFiscale ?? '',
    regimeFiscale: s.regimeFiscale ?? '',
    ritenutaType: String(s.ritenutaType ?? 0),
    codiceDestinatario: s.codiceDestinatario ?? '',
    pec: s.pec ?? '',
    defaultExpenseAccountCode: s.defaultExpenseAccountCode ?? '',
  };
}

function detailToForm(s: SupplierDetail): SupplierFormState {
  return {
    company: s.company,
    contact: s.contact,
    email: s.email,
    phone: s.phone,
    piva: s.piva,
    iban: s.iban ?? '',
    address: s.address ?? '',
    category: s.category,
    buildingIds: s.buildings?.map((b) => b.id) ?? [],
    ...fiscalFromDetail(s),
  };
}

function useSupplierEdit(id: string): {
  form: SupplierFormState;
  setForm: React.Dispatch<React.SetStateAction<SupplierFormState>>;
  loading: boolean;
  notFound: boolean;
} {
  const empty: SupplierFormState = {
    company: '',
    contact: '',
    email: '',
    phone: '',
    piva: '',
    iban: '',
    address: '',
    category: '',
    buildingIds: [],
    ...EMPTY_FISCAL_VALUES,
  };
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setForm(detailToForm(await api<SupplierDetail>(`/suppliers/${id}`)));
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

export default function SupplierEditPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { form, setForm, loading, notFound } = useSupplierEdit(id);
  const [saving, setSaving] = useState(false);

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }

  async function handleSubmit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const error = validateSupplierEditForm(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      await api(`/suppliers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...form,
          iban: form.iban || undefined,
          address: form.address || undefined,
          buildingIds: form.buildingIds.length > 0 ? form.buildingIds : undefined,
          ...fiscalPayload(form),
        }),
      });
      toast.success('Fornitore aggiornato');
      router.push(`/studio/fornitori/${id}`);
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
    return <EmptyState icon={Truck} title="Fornitore non trovato" />;
  }

  return (
    <div>
      <PageHeader
        title="Modifica Fornitore"
        breadcrumbs={[
          { label: 'Fornitori', href: '/studio/fornitori' },
          { label: form.company, href: `/studio/fornitori/${id}` },
          { label: 'Modifica' },
        ]}
      />
      <SupplierForm
        form={form}
        handleChange={handleChange}
        setForm={setForm}
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        onCancel={() => {
          router.push(`/studio/fornitori/${id}`);
        }}
        saving={saving}
      />
    </div>
  );
}
