import { type ReactElement, type SyntheticEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { AlertTriangle } from 'lucide-react';
import { TRANSACTION_AMOUNT_MIN, TRANSACTION_DESCRIPTION_MAX, TRANSACTION_DESCRIPTION_MIN } from '@/lib/validators';
import { SUGGESTED_TRANSACTION_CATEGORIES, TRANSACTION_CATEGORY_LABELS } from '@civicozero/shared/types/enums';

import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { AttachmentsField } from './_attachments-field';
interface BuildingOption {
  id: string;
  name: string;
}

interface FormState {
  date: string;
  description: string;
  amount: string;
  type: string;
  category: string;
  source: string;
  buildingId: string;
  netAmount: string;
  vatRate: string;
  paymentDueDate: string;
  maintenanceId: string;
  fiscalYear: string;
}

interface MaintenanceOption {
  id: string;
  title: string;
  kind?: 'intervento' | 'fornitura';
}

function maintenanceOptionLabel(m: MaintenanceOption): string {
  if (m.kind === 'fornitura') {
    return `${m.title} (fornitura)`;
  }
  if (m.kind === 'intervento') {
    return `${m.title} (intervento)`;
  }
  return m.title;
}

interface DuplicateInfo {
  warning?: string;
  duplicates?: { id: string; date: string; description: string; amount: number }[];
}

interface TransactionFormProps {
  form: FormState;
  buildings: BuildingOption[];
  maintenances?: MaintenanceOption[];
  saving: boolean;
  duplicateWarning: DuplicateInfo | null;
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  onSubmit: (e: SyntheticEvent) => void;
  onForceCreate: (e: SyntheticEvent) => void;
  onCancel: () => void;
  submitLabel?: string;
  attachments?: File[];
  onAddAttachments?: (files: File[]) => void;
  onRemoveAttachment?: (index: number) => void;
}

export type { FormState, BuildingOption, MaintenanceOption, DuplicateInfo };

function CategoryField({ value, onChange }: { value: string; onChange: (v: string) => void }): ReactElement {
  const currentLower = value.trim().toLowerCase();
  return (
    <div className="space-y-1.5">
      <TextField
        label="Categoria"
        type="text"
        value={value}
        placeholder="Es. pulizie, idraulica"
        onChange={(e) => {
          onChange(e.target.value);
        }}
        required
      />
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTED_TRANSACTION_CATEGORIES.map((c) => {
          const active = currentLower === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => {
                onChange(c);
              }}
              className={`px-2 py-1 text-xs rounded-md border transition-colors ${active ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-muted'}`}
            >
              {TRANSACTION_CATEGORY_LABELS[c]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function VatFields({
  form,
  handleChange,
}: {
  form: FormState;
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
}): ReactElement {
  return (
    <div className="border-t pt-4">
      <h4 className="text-sm font-semibold mb-3">Dati IVA (opzionali)</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TextField
          label="Importo netto"
          type="number"
          value={form.netAmount}
          placeholder="es. 204,92"
          step="0.01"
          onChange={handleChange('netAmount')}
        />
        <TextField
          label="Aliquota IVA (%)"
          type="number"
          value={form.vatRate}
          placeholder="es. 22"
          min={0}
          max={100}
          step="0.01"
          onChange={handleChange('vatRate')}
        />
      </div>
    </div>
  );
}

function DuplicateWarningBanner({
  warning,
  onForceCreate,
}: {
  warning: DuplicateInfo;
  onForceCreate: (e: SyntheticEvent) => void;
}): ReactElement {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-amber-800">{warning.warning}</p>
          {warning.duplicates && warning.duplicates.length > 0 && (
            <ul className="mt-2 text-xs text-amber-700 space-y-1">
              {warning.duplicates.map((d) => (
                <li key={d.id}>
                  {d.date} &mdash; {d.description} &mdash; {d.amount}
                </li>
              ))}
            </ul>
          )}
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onForceCreate}>
            Crea comunque
          </Button>
        </div>
      </div>
    </div>
  );
}

export function TransactionForm({
  form,
  buildings,
  maintenances,
  saving,
  duplicateWarning,
  handleChange,
  setForm,
  onSubmit,
  onForceCreate,
  onCancel,
  submitLabel,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
}: TransactionFormProps): ReactElement {
  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Dettagli Transazione</CardTitle>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Data" required>
              <DatePicker
                value={form.date}
                onChange={(v) => {
                  setForm((p) => ({ ...p, date: v }));
                }}
              />
            </FormField>
            <ComboSelect
              label="Immobile"
              value={form.buildingId}
              onChange={(v) => {
                setForm((p) => ({ ...p, buildingId: v }));
              }}
              options={buildings.map((b) => ({ value: b.id, label: b.name }))}
              searchable
              placeholder="Seleziona immobile"
            />
            <TextField
              label="Descrizione"
              type="text"
              value={form.description}
              placeholder="Es. Pulizia scale marzo 2026"
              maxLength={TRANSACTION_DESCRIPTION_MAX}
              minLength={TRANSACTION_DESCRIPTION_MIN}
              onChange={handleChange('description')}
              required
            />
            <TextField
              label="Importo lordo"
              type="number"
              value={form.amount}
              placeholder="es. 250,00"
              min={TRANSACTION_AMOUNT_MIN}
              step="0.01"
              onChange={handleChange('amount')}
              required
            />
            <ComboSelect
              label="Tipo"
              value={form.type}
              onChange={(v) => {
                setForm((p) => ({ ...p, type: v }));
              }}
              options={[
                { value: 'entrata', label: 'Entrata' },
                { value: 'uscita', label: 'Uscita' },
              ]}
              placeholder="Seleziona tipo"
            />
            <CategoryField
              value={form.category}
              onChange={(v) => {
                setForm((p) => ({ ...p, category: v }));
              }}
            />
            <ComboSelect
              label="Origine"
              value={form.source}
              onChange={(v) => {
                setForm((p) => ({ ...p, source: v }));
              }}
              options={[
                { value: 'supplier', label: 'Fornitore' },
                { value: 'building', label: 'Condominio' },
                { value: 'studio', label: 'Studio' },
                { value: 'third_party', label: 'Terzi' },
              ]}
              placeholder="Seleziona origine"
            />
            {form.type === 'uscita' && (
              <FormField label="Scadenza pagamento (fattura fornitore)">
                <DatePicker
                  value={form.paymentDueDate}
                  onChange={(v) => {
                    setForm((p) => ({ ...p, paymentDueDate: v }));
                  }}
                />
              </FormField>
            )}
            <FormField label="Esercizio fiscale (opzionale)">
              <Input
                type="number"
                value={form.fiscalYear}
                placeholder="Auto da data"
                onChange={handleChange('fiscalYear')}
                min={1900}
                max={3000}
                step={1}
              />
            </FormField>
            {maintenances && maintenances.length > 0 && (
              <ComboSelect
                label="Intervento o fornitura collegato (opzionale)"
                value={form.maintenanceId}
                onChange={(v) => {
                  setForm((p) => ({ ...p, maintenanceId: v }));
                }}
                options={[
                  { value: '', label: 'Nessuno' },
                  ...maintenances.map((m) => ({ value: m.id, label: maintenanceOptionLabel(m) })),
                ]}
                searchable
                placeholder="Seleziona intervento o fornitura"
              />
            )}
          </div>

          <VatFields form={form} handleChange={handleChange} />

          {attachments && onAddAttachments && onRemoveAttachment && (
            <AttachmentsField files={attachments} onAdd={onAddAttachments} onRemove={onRemoveAttachment} />
          )}

          {duplicateWarning && <DuplicateWarningBanner warning={duplicateWarning} onForceCreate={onForceCreate} />}

          <div className="flex items-center gap-3 pt-4">
            <Button type="submit" disabled={saving}>
              {saving ? 'Salvataggio...' : (submitLabel ?? 'Crea Transazione')}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Annulla
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
