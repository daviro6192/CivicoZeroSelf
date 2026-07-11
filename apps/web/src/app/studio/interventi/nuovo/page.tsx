'use client';

import { type ReactElement, type SyntheticEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { MaintenanceFormFields, type MaintenanceForm, useFormHandlers, useSuppliersForBuilding } from './_components';

function validateMaintenanceForm(form: MaintenanceForm): string | null {
  if (form.title.trim().length < 5) {
    return 'Inserisci un titolo (minimo 5 caratteri)';
  }
  if (!form.buildingId) {
    return 'Seleziona un immobile';
  }
  if (!form.category) {
    return 'Seleziona una categoria';
  }
  return null;
}

function formToPayload(form: MaintenanceForm): Record<string, unknown> {
  return {
    title: form.title,
    buildingId: form.buildingId,
    supplierId: form.supplierId || undefined,
    category: form.category,
    priority: form.priority,
    cost: form.cost ? parseFloat(form.cost) : undefined,
    scheduledDate: form.scheduledDate || undefined,
    description: form.description || undefined,
  };
}

export default function MaintenanceCreatePage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildingOptions();
  const { form, handleChange, handleSelectChange } = useFormHandlers();
  const suppliers = useSuppliersForBuilding(form.buildingId);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: SyntheticEvent): Promise<void> {
    e.preventDefault();
    const error = validateMaintenanceForm(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      const result = await api<{ id: string }>('/maintenances', {
        method: 'POST',
        body: JSON.stringify(formToPayload(form)),
      });
      toast.success('Intervento creato');
      router.push(`/studio/interventi/${result.id}`);
    } catch {
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Nuovo intervento"
        breadcrumbs={[{ label: 'Interventi', href: '/studio/interventi' }, { label: 'Nuovo intervento' }]}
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
            />
            <div className="flex items-center gap-3 pt-4">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Crea intervento
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  router.push('/studio/interventi');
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
