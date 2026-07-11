import { type ReactElement, type SyntheticEvent, useState, useEffect, useCallback } from 'react';
import { Building2, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';
import {
  COMPANY_NAME_MAX,
  COMPANY_NAME_MIN,
  CONTACT_NAME_MAX,
  CONTACT_NAME_MIN,
  IBAN_PATTERN,
  PHONE_PATTERN,
  PIVA_PATTERN,
} from '@/lib/validators';

import { SupplierFiscalFields, type SupplierFiscalValues } from './_fiscal-fields';

interface FormData extends SupplierFiscalValues {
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

interface BuildingOption {
  id: string;
  name: string;
}

function useBuildingOptions(): BuildingOption[] {
  const [options, setOptions] = useState<BuildingOption[]>([]);
  const load = useCallback(async () => {
    try {
      const res = await api<{ data: BuildingOption[] }>('/buildings?limit=100');
      setOptions(res.data.map((b) => ({ id: b.id, name: b.name })));
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return options;
}

export function SupplierForm({
  form,
  handleChange,
  setForm,
  onSubmit,
  onCancel,
  saving = false,
}: {
  form: FormData;
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  setForm: React.Dispatch<React.SetStateAction<FormData>>;
  onSubmit: (e: SyntheticEvent) => void;
  onCancel: () => void;
  saving?: boolean;
}): ReactElement {
  const buildings = useBuildingOptions();
  const available = buildings.filter((b) => !form.buildingIds.includes(b.id));

  return (
    <Card className="max-w-2xl mx-auto">
      <CardContent className="pt-6">
        <form noValidate onSubmit={onSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <TextField
              label="Ragione Sociale"
              type="text"
              value={form.company}
              placeholder="Es. Idraulica Rossi S.r.l."
              maxLength={COMPANY_NAME_MAX}
              minLength={COMPANY_NAME_MIN}
              onChange={handleChange('company')}
              required
            />
            <TextField
              label="Referente"
              type="text"
              value={form.contact}
              placeholder="Nome e cognome"
              maxLength={CONTACT_NAME_MAX}
              minLength={CONTACT_NAME_MIN}
              onChange={handleChange('contact')}
              required
            />
            <TextField
              label="Email"
              type="email"
              value={form.email}
              placeholder="info@azienda.it"
              onChange={handleChange('email')}
              required
            />
            <TextField
              label="Telefono"
              type="tel"
              value={form.phone}
              placeholder="+39 02 1234567"
              pattern={PHONE_PATTERN}
              onChange={handleChange('phone')}
              required
            />
            <TextField
              label="P.IVA"
              type="text"
              value={form.piva}
              placeholder="12345678901"
              pattern={PIVA_PATTERN}
              onChange={handleChange('piva')}
              required
            />
            <TextField
              label="IBAN"
              type="text"
              value={form.iban}
              placeholder="IT60X0542811101000000123456"
              pattern={IBAN_PATTERN}
              onChange={handleChange('iban')}
            />
            <TextField
              label="Indirizzo"
              type="text"
              value={form.address}
              placeholder="Via, numero civico, CAP, Città"
              onChange={handleChange('address')}
            />
            <ComboSelect
              label="Categoria"
              value={form.category}
              onChange={(v) => {
                setForm((p) => ({ ...p, category: v }));
              }}
              options={[
                { value: 'idraulica', label: 'Idraulica' },
                { value: 'elettricista', label: 'Elettricista' },
                { value: 'pulizie', label: 'Pulizie' },
                { value: 'ascensori', label: 'Ascensori' },
                { value: 'giardinaggio', label: 'Giardinaggio' },
                { value: 'edilizia', label: 'Edilizia' },
                { value: 'altro', label: 'Altro' },
              ]}
              placeholder="Seleziona categoria"
            />
          </div>
          <SupplierFiscalFields form={form} handleChange={handleChange} setForm={setForm} />
          <FormField label="Immobili collegati">
            <ComboSelect
              value=""
              onChange={(v) => {
                if (!v) {
                  return;
                }
                if (v === '__all__') {
                  setForm((p) => ({ ...p, buildingIds: buildings.map((b) => b.id) }));
                  return;
                }
                if (!form.buildingIds.includes(v)) {
                  setForm((p) => ({ ...p, buildingIds: [...p.buildingIds, v] }));
                }
              }}
              options={[
                ...(available.length > 1 ? [{ value: '__all__', label: 'Tutti gli immobili' }] : []),
                ...available.map((b) => ({ value: b.id, label: b.name })),
              ]}
              placeholder="Seleziona immobile..."
            />
            {form.buildingIds.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {form.buildingIds.map((id) => {
                  const b = buildings.find((x) => x.id === id);
                  return (
                    <Badge key={id} variant="secondary" className="gap-1 pr-1">
                      <Building2 className="h-3 w-3" />
                      {b?.name ?? id}
                      <button
                        type="button"
                        className="ml-1 rounded-full hover:bg-gray-300/50 p-0.5"
                        onClick={() => {
                          setForm((p) => ({ ...p, buildingIds: p.buildingIds.filter((x) => x !== id) }));
                        }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  );
                })}
              </div>
            )}
          </FormField>
          <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:items-center">
            <Button type="button" variant="outline" onClick={onCancel} className="w-full sm:w-auto">
              Annulla
            </Button>
            <Button type="submit" disabled={saving} className="w-full sm:w-auto">
              {saving ? 'Salvataggio...' : 'Salva Fornitore'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
