import { type ReactElement, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { ComboSelect } from '@/components/ui/combo-select';
import { MAINTENANCE_DESCRIPTION_MAX, MAINTENANCE_TITLE_MAX, MAINTENANCE_TITLE_MIN } from '@/lib/validators';
import { TextField } from '@/components/ui/text-field';
import { TextareaField } from '@/components/ui/textarea-field';
import { FormField } from '@/components/ui/form-field';
import { DateTimePicker } from '@/components/ui/date-time-picker';
interface BuildingOption {
  id: string;
  name: string;
}

interface SupplierOption {
  id: string;
  company: string;
}

export interface MaintenanceForm {
  title: string;
  buildingId: string;
  supplierId: string;
  category: string;
  priority: string;
  cost: string;
  scheduledDate: string;
  description: string;
}

const EMPTY_FORM: MaintenanceForm = {
  title: '',
  buildingId: '',
  supplierId: '',
  category: '',
  priority: '',
  cost: '',
  scheduledDate: '',
  description: '',
};

// in un intervento si scelgono solo i fornitori collegati a quell'immobile
// (o che vi hanno gia lavorato): senza immobile selezionato la lista resta vuota.
export function useSuppliersForBuilding(buildingId: string): SupplierOption[] {
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  useEffect(() => {
    if (!buildingId) {
      setSuppliers([]);
      return;
    }
    void api<{ data: SupplierOption[] }>(`/suppliers?buildingId=${buildingId}&limit=100`)
      .then((res) => {
        setSuppliers(res.data);
      })
      .catch(() => {
        setSuppliers([]);
      });
  }, [buildingId]);
  return suppliers;
}

export function useFormHandlers(initial?: MaintenanceForm): {
  form: MaintenanceForm;
  setForm: React.Dispatch<React.SetStateAction<MaintenanceForm>>;
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleSelectChange: (field: string, value: string) => void;
} {
  const [form, setForm] = useState(initial ?? EMPTY_FORM);
  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }
  function handleSelectChange(field: string, value: string): void {
    setForm((prev) => {
      // suppliers are building-scoped: changing the building invalidates a supplier picked for the previous one
      if (field === 'buildingId' && value !== prev.buildingId) {
        return { ...prev, buildingId: value, supplierId: '' };
      }
      return { ...prev, [field]: value };
    });
  }
  return { form, setForm, handleChange, handleSelectChange };
}

interface MaintenanceFormFieldsProps {
  form: MaintenanceForm;
  buildings: BuildingOption[];
  suppliers: SupplierOption[];
  onChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onSelectChange: (field: string, value: string) => void;
  mode?: 'intervento' | 'fornitura';
}

const INTERVENTO_CATEGORY_OPTIONS = [
  { value: 'idraulica', label: 'Idraulica' },
  { value: 'elettrica', label: 'Elettrica' },
  { value: 'edilizia', label: 'Edilizia' },
  { value: 'pulizie', label: 'Pulizie' },
  { value: 'ascensore', label: 'Ascensore' },
  { value: 'giardinaggio', label: 'Giardinaggio' },
  { value: 'altro', label: 'Altro' },
];

const FORNITURA_CATEGORY_OPTIONS = [
  { value: 'elettricita', label: 'Elettricita' },
  { value: 'gas', label: 'Gas' },
  { value: 'acqua', label: 'Acqua' },
  { value: 'internet', label: 'Internet' },
  { value: 'telefono', label: 'Telefono' },
  { value: 'altro', label: 'Altro' },
];

export function MaintenanceFormFields({
  form,
  buildings,
  suppliers,
  onChange,
  onSelectChange,
  mode = 'intervento',
}: MaintenanceFormFieldsProps): ReactElement {
  const isFornitura = mode === 'fornitura';
  const categoryOptions = isFornitura ? FORNITURA_CATEGORY_OPTIONS : INTERVENTO_CATEGORY_OPTIONS;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <TextField
        label="Titolo"
        type="text"
        value={form.title}
        placeholder={isFornitura ? 'Es. Luce parti comuni' : 'Es. Riparazione perdita acqua piano 3'}
        maxLength={MAINTENANCE_TITLE_MAX}
        minLength={MAINTENANCE_TITLE_MIN}
        onChange={onChange('title')}
        required
      />
      <ComboSelect
        label="Immobile"
        value={form.buildingId}
        onChange={(v) => {
          onSelectChange('buildingId', v);
        }}
        options={buildings.map((b) => ({ value: b.id, label: b.name }))}
        searchable
        placeholder="Seleziona"
      />
      <ComboSelect
        label="Fornitore"
        value={form.supplierId}
        onChange={(v) => {
          onSelectChange('supplierId', v);
        }}
        options={suppliers.map((s) => ({ value: s.id, label: s.company }))}
        searchable
        placeholder="Seleziona"
      />
      <ComboSelect
        label="Categoria"
        value={form.category}
        onChange={(v) => {
          onSelectChange('category', v);
        }}
        options={categoryOptions}
        placeholder="Seleziona"
      />
      {!isFornitura && (
        <ComboSelect
          label="Priorità"
          value={form.priority}
          onChange={(v) => {
            onSelectChange('priority', v);
          }}
          options={[
            { value: 'alta', label: 'Alta' },
            { value: 'media', label: 'Media' },
            { value: 'bassa', label: 'Bassa' },
          ]}
          placeholder="Seleziona"
        />
      )}
      <TextField
        label={isFornitura ? 'Importo Mensile (EUR)' : 'Costo Preventivato (EUR)'}
        type="number"
        value={form.cost}
        placeholder="Es. 150"
        min={0}
        step="0.01"
        onChange={onChange('cost')}
      />
      <FormField label={isFornitura ? 'Prossima Scadenza' : 'Data Programmata'}>
        <DateTimePicker
          value={form.scheduledDate}
          onChange={(v) => {
            onSelectChange('scheduledDate', v);
          }}
        />
      </FormField>
      <TextareaField
        label="Descrizione"
        value={form.description}
        placeholder={isFornitura ? 'Note sulla fornitura...' : "Descrivi l'intervento richiesto..."}
        maxLength={MAINTENANCE_DESCRIPTION_MAX}
        onChange={onChange('description')}
        textareaClassName="min-h-[100px]"
      />
    </div>
  );
}
