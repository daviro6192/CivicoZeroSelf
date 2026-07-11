'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Layers, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import { UnitEditForm, type UnitDetail, type UnitFormState } from '../_components';
import { UnitDetailView } from './_components';
import { OwnershipHistoryCard } from './_ownership-history';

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

function unitToForm(u: UnitDetail): UnitFormState {
  return {
    floor: String(u.floor),
    number: u.number,
    type: u.type,
    sqm: String(u.sqm),
    millesimi: String(u.millesimi),
    foglio: u.foglio ?? '',
    particella: u.particella ?? '',
    subalterno: u.subalterno ?? '',
    categoriaCatastale: u.categoriaCatastale ?? '',
    renditaCatastale: u.renditaCatastale ? String(u.renditaCatastale) : '',
    occupantsCount: u.occupantsCount !== undefined ? String(u.occupantsCount) : '',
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

function useUnitForm(unit: UnitDetail | null): {
  form: UnitFormState;
  setForm: React.Dispatch<React.SetStateAction<UnitFormState>>;
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
} {
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (unit) {
      setForm(unitToForm(unit));
    }
  }, [unit]);

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }

  return { form, setForm, handleChange };
}

function useUnitDetail(unitId: string): {
  unit: UnitDetail | null;
  loading: boolean;
  setUnit: React.Dispatch<React.SetStateAction<UnitDetail | null>>;
} {
  const [unit, setUnit] = useState<UnitDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUnit(await api<UnitDetail>(`/units/${unitId}`));
    } catch {
    } finally {
      setLoading(false);
    }
  }, [unitId]);
  useEffect(() => {
    void load();
  }, [load]);
  return { unit, loading, setUnit };
}

interface UnitPageContentProps {
  unit: UnitDetail;
  buildingId: string;
  editing: boolean;
  saving: boolean;
  form: UnitFormState;
  onChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  setForm: React.Dispatch<React.SetStateAction<UnitFormState>>;
  setUnit: React.Dispatch<React.SetStateAction<UnitDetail | null>>;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: () => void;
  onDelete: () => void;
}

function UnitPageContent({
  unit,
  buildingId,
  editing,
  saving,
  form,
  onChange,
  setForm,
  setUnit,
  onEdit,
  onCancelEdit,
  onSave,
  onDelete,
}: UnitPageContentProps): ReactElement {
  return (
    <div>
      <PageHeader
        title={`Unità ${unit.number}`}
        breadcrumbs={[
          { label: 'Immobili', href: '/studio/immobili' },
          { label: 'Dettaglio', href: `/studio/immobili/${buildingId}` },
          { label: `Unità ${unit.number}` },
        ]}
        actions={
          <div className="flex gap-2">
            {!editing && (
              <Button variant="outline" size="sm" onClick={onEdit}>
                Modifica
              </Button>
            )}
            <Button variant="destructive" size="sm" onClick={onDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              Elimina
            </Button>
          </div>
        }
      />
      {editing ? (
        <UnitEditForm
          form={form}
          onChange={onChange}
          setForm={setForm}
          saving={saving}
          onSave={onSave}
          onCancel={onCancelEdit}
        />
      ) : (
        <>
          <UnitDetailView unit={unit} buildingId={buildingId} onUnitUpdated={setUnit} />
          <OwnershipHistoryCard unitId={unit.id} buildingId={buildingId} />
        </>
      )}
    </div>
  );
}

export default function UnitDetailPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const buildingId = params.id as string;
  const unitId = params.unitId as string;
  const { unit, loading, setUnit } = useUnitDetail(unitId);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const { form, setForm, handleChange } = useUnitForm(unit);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const res = await api<UnitDetail>(`/units/${unitId}`, {
        method: 'PATCH',
        body: JSON.stringify(buildPayload(form)),
      });
      setUnit(res);
      setEditing(false);
      toast.success('Unità aggiornata');
    } catch {
      // listener globale gestisce
    } finally {
      setSaving(false);
    }
  }, [form, unitId, setUnit]);

  const handleDelete = useCallback(async () => {
    if (!confirm('Sei sicuro di voler eliminare questa unità?')) {
      return;
    }
    try {
      await api(`/units/${unitId}`, { method: 'DELETE' });
      toast.success('Unità eliminata');
      router.push(`/studio/immobili/${buildingId}`);
    } catch {}
  }, [unitId, buildingId, router]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!unit) {
    return <EmptyState icon={Layers} title="Unità non trovata" />;
  }

  return (
    <UnitPageContent
      unit={unit}
      buildingId={buildingId}
      editing={editing}
      saving={saving}
      form={form}
      onChange={handleChange}
      setForm={setForm}
      setUnit={setUnit}
      onEdit={() => {
        setEditing(true);
      }}
      onCancelEdit={() => {
        setEditing(false);
      }}
      onSave={() => {
        void handleSave();
      }}
      onDelete={() => {
        void handleDelete();
      }}
    />
  );
}
