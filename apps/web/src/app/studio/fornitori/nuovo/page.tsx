'use client';

import { type ReactElement, type SyntheticEvent, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { SupplierForm } from './_components';
import { EMPTY_FISCAL_VALUES, fiscalPayload, type SupplierFiscalValues } from './_fiscal-fields';
import { isValidEmail, isValidPiva, isValidPhone } from '@/lib/validators';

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

function validateSupplierForm(form: SupplierFormState): string | null {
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
  if (!form.category) {
    return 'Seleziona una categoria';
  }
  return null;
}

function SupplierCreatePageInner(): ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialBuildingId = searchParams.get('buildingId');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    company: '',
    contact: '',
    email: '',
    phone: '',
    piva: '',
    iban: '',
    address: '',
    category: '',
    buildingIds: initialBuildingId ? [initialBuildingId] : [],
    ...EMPTY_FISCAL_VALUES,
  });

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }

  async function handleSubmit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const error = validateSupplierForm(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      const result = await api<{ kind: 'supplier' | 'link_request' }>('/suppliers', {
        method: 'POST',
        body: JSON.stringify({
          company: form.company,
          contact: form.contact,
          email: form.email,
          phone: form.phone,
          piva: form.piva,
          iban: form.iban || undefined,
          address: form.address || undefined,
          category: form.category,
          buildingIds: form.buildingIds.length > 0 ? form.buildingIds : undefined,
          ...fiscalPayload(form),
        }),
      });
      if (result.kind === 'link_request') {
        toast.success('Richiesta di collegamento inviata. Il fornitore dovrà accettarla dal suo portale.');
      } else {
        toast.success('Fornitore creato con successo');
      }
      router.push('/studio/fornitori');
    } catch {
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Nuovo Fornitore"
        breadcrumbs={[{ label: 'Fornitori', href: '/studio/fornitori' }, { label: 'Nuovo Fornitore' }]}
      />
      <SupplierForm
        form={form}
        handleChange={handleChange}
        setForm={setForm}
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        onCancel={() => {
          router.push('/studio/fornitori');
        }}
        saving={saving}
      />
    </div>
  );
}

export default function SupplierCreatePage(): ReactElement {
  return (
    <Suspense>
      <SupplierCreatePageInner />
    </Suspense>
  );
}
