'use client';

import { type ReactElement, type SyntheticEvent, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { MaintenanceFormFields, type MaintenanceForm, useFormHandlers } from '../../../interventi/nuovo/_components';

interface SupplierOption {
  id: string;
  company: string;
}

interface SupplyDetail {
  title: string;
  buildingId: string;
  supplierId?: string;
  category: string;
  cost?: number;
  scheduledDate?: string;
  description?: string;
}

function detailToForm(m: SupplyDetail): MaintenanceForm {
  return {
    title: m.title,
    buildingId: m.buildingId,
    supplierId: m.supplierId ?? '',
    category: m.category,
    priority: '',
    cost: m.cost?.toString() ?? '',
    scheduledDate: m.scheduledDate ? m.scheduledDate.slice(0, 16) : '',
    description: m.description ?? '',
  };
}

function useSupplyEdit(id: string, setForm: (f: MaintenanceForm) => void): { loading: boolean; notFound: boolean } {
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const load = useCallback(async () => {
    try {
      setForm(detailToForm(await api<SupplyDetail>(`/maintenances/${id}`)));
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id, setForm]);
  useEffect(() => {
    void load();
  }, [load]);
  return { loading, notFound };
}

function formToPayload(form: MaintenanceForm): Record<string, unknown> {
  return {
    title: form.title,
    supplierId: form.supplierId || undefined,
    category: form.category,
    cost: form.cost ? parseFloat(form.cost) : undefined,
    scheduledDate: form.scheduledDate || undefined,
    description: form.description || undefined,
  };
}

function useSupplierOptions(): SupplierOption[] {
  const { data } = usePaginatedQuery<SupplierOption>({
    endpoint: '/suppliers',
    initialLimit: 100,
    errorMessage: 'Errore nel caricamento dei fornitori',
  });
  return data;
}

export default function SupplyEditPage(): ReactElement {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const buildings = useBuildingOptions();
  const suppliers = useSupplierOptions();
  const { form, setForm, handleChange, handleSelectChange } = useFormHandlers();
  const { loading, notFound } = useSupplyEdit(id, setForm);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/maintenances/${id}`, { method: 'PATCH', body: JSON.stringify(formToPayload(form)) });
      toast.success('Fornitura aggiornata');
      router.push(`/studio/forniture/${id}`);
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
    return <EmptyState icon={Zap} title="Fornitura non trovata" />;
  }

  return (
    <div>
      <PageHeader
        title="Modifica fornitura"
        breadcrumbs={[
          { label: 'Forniture', href: '/studio/forniture' },
          { label: form.title, href: `/studio/forniture/${id}` },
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
            className="space-y-6"
          >
            <MaintenanceFormFields
              form={form}
              buildings={buildings}
              suppliers={suppliers}
              onChange={handleChange}
              onSelectChange={handleSelectChange}
              mode="fornitura"
            />
            <div className="flex items-center gap-3 pt-4">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Salva Modifiche
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  router.push(`/studio/forniture/${id}`);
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
