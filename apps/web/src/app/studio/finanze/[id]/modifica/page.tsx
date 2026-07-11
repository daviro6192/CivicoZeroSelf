'use client';

import { type ReactElement, type SyntheticEvent, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { TransactionForm, type FormState } from '../../nuova-transazione/_components';
import { ExistingAttachments } from './_existing-attachments';

interface TransactionDetail {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: string;
  category: string;
  source: string;
  buildingId: string;
  netAmount?: number;
  vatRate?: number;
  paymentDueDate?: string;
  maintenanceId?: string;
  fiscalYear?: number;
  attachmentIds?: string[];
}

function detailToForm(t: TransactionDetail): FormState {
  return {
    date: t.date,
    description: t.description,
    amount: String(t.amount),
    type: t.type,
    category: t.category,
    source: t.source,
    buildingId: t.buildingId,
    netAmount: t.netAmount ? String(t.netAmount) : '',
    vatRate: t.vatRate ? String(t.vatRate) : '',
    paymentDueDate: t.paymentDueDate ?? '',
    maintenanceId: t.maintenanceId ?? '',
    fiscalYear: t.fiscalYear !== undefined ? String(t.fiscalYear) : '',
  };
}

function useTransactionEdit(id: string): {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  loading: boolean;
  notFound: boolean;
  attachmentIds: string[];
} {
  const empty: FormState = {
    date: '',
    description: '',
    amount: '',
    type: '',
    category: '',
    source: '',
    buildingId: '',
    netAmount: '',
    vatRate: '',
    paymentDueDate: '',
    maintenanceId: '',
    fiscalYear: '',
  };
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const detail = await api<TransactionDetail>(`/transactions/${id}`);
      setForm(detailToForm(detail));
      setAttachmentIds(detail.attachmentIds ?? []);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);
  return { form, setForm, loading, notFound, attachmentIds };
}

export default function TransactionEditPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { form, setForm, loading, notFound, attachmentIds } = useTransactionEdit(id);
  const buildings = useBuildingOptions();
  const [saving, setSaving] = useState(false);

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }

  async function handleSubmit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/transactions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          date: form.date,
          description: form.description,
          amount: Number(form.amount),
          type: form.type,
          category: form.category,
          source: form.source,
          netAmount: form.netAmount ? Number(form.netAmount) : undefined,
          vatRate: form.vatRate ? Number(form.vatRate) : undefined,
          fiscalYear: form.fiscalYear ? Number(form.fiscalYear) : undefined,
        }),
      });
      toast.success('Transazione aggiornata');
      router.push('/studio/finanze');
    } catch {
      toast.error("Errore nell'aggiornamento della transazione");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (notFound) {
    return <EmptyState icon={Receipt} title="Transazione non trovata" />;
  }

  return (
    <div>
      <PageHeader
        title="Modifica Transazione"
        breadcrumbs={[{ label: 'Finanze', href: '/studio/finanze' }, { label: 'Modifica' }]}
      />
      <TransactionForm
        form={form}
        buildings={buildings}
        saving={saving}
        duplicateWarning={null}
        handleChange={handleChange}
        setForm={setForm}
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        onForceCreate={(e) => {
          void handleSubmit(e);
        }}
        onCancel={() => {
          router.push('/studio/finanze');
        }}
        submitLabel="Salva Modifiche"
      />
      <div className="max-w-2xl mx-auto mt-4">
        <ExistingAttachments ids={attachmentIds} />
      </div>
    </div>
  );
}
