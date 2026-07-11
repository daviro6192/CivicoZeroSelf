import { type ReactElement } from 'react';
import { ComboSelect } from '@/components/ui/combo-select';
import { TextField } from '@/components/ui/text-field';
import { REGIMI_FISCALI, REGIME_FISCALE_LABELS } from '@civicozero/shared/types/enums';

export interface SupplierFiscalValues {
  codiceFiscale: string;
  regimeFiscale: string;
  ritenutaType: string;
  codiceDestinatario: string;
  pec: string;
  defaultExpenseAccountCode: string;
}

// Expense accounts of the default condominium chart (fase 2 will resolve per building).
export const EXPENSE_ACCOUNT_OPTIONS = [
  { value: '', label: 'Nessun mastro predefinito' },
  { value: '5.01', label: '5.01 Energia elettrica' },
  { value: '5.02', label: '5.02 Gas' },
  { value: '5.03', label: '5.03 Acqua' },
  { value: '5.04', label: '5.04 Riscaldamento' },
  { value: '5.10', label: '5.10 Pulizie' },
  { value: '5.11', label: '5.11 Giardinaggio' },
  { value: '5.12', label: '5.12 Ascensore' },
  { value: '5.20', label: '5.20 Manutenzioni' },
  { value: '5.30', label: '5.30 Assicurazione' },
  { value: '5.40', label: '5.40 Compenso amministratore' },
  { value: '5.50', label: '5.50 Spese bancarie' },
  { value: '5.90', label: '5.90 Altri costi' },
];

export const RITENUTA_OPTIONS = [
  { value: '0', label: 'Nessuna ritenuta (0%)' },
  { value: '4', label: 'Ritenuta 4% (condominio sostituto d’imposta)' },
  { value: '20', label: 'Ritenuta 20% (lavoro autonomo)' },
];

export function SupplierFiscalFields<T extends SupplierFiscalValues>({
  form,
  handleChange,
  setForm,
}: {
  form: T;
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  setForm: React.Dispatch<React.SetStateAction<T>>;
}): ReactElement {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium">Dati fiscali</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <TextField
          label="Codice Fiscale"
          type="text"
          value={form.codiceFiscale}
          placeholder="11 cifre o 16 caratteri"
          maxLength={16}
          onChange={handleChange('codiceFiscale')}
        />
        <ComboSelect
          label="Regime fiscale"
          value={form.regimeFiscale}
          onChange={(v) => {
            setForm((p) => ({ ...p, regimeFiscale: v }));
          }}
          options={[
            { value: '', label: 'Non specificato' },
            ...REGIMI_FISCALI.map((code) => ({ value: code, label: `${code} — ${REGIME_FISCALE_LABELS[code]}` })),
          ]}
          placeholder="Non specificato"
        />
        <ComboSelect
          label="Ritenuta d'acconto predefinita"
          value={form.ritenutaType}
          onChange={(v) => {
            setForm((p) => ({ ...p, ritenutaType: v || '0' }));
          }}
          options={RITENUTA_OPTIONS}
        />
        <ComboSelect
          label="Mastro di spesa predefinito"
          value={form.defaultExpenseAccountCode}
          onChange={(v) => {
            setForm((p) => ({ ...p, defaultExpenseAccountCode: v }));
          }}
          options={EXPENSE_ACCOUNT_OPTIONS}
          placeholder="Nessun mastro predefinito"
        />
        <TextField
          label="Codice destinatario SDI"
          type="text"
          value={form.codiceDestinatario}
          placeholder="Es. M5UXCR1"
          maxLength={7}
          onChange={handleChange('codiceDestinatario')}
        />
        <TextField
          label="PEC"
          type="email"
          value={form.pec}
          placeholder="pec@azienda.it"
          onChange={handleChange('pec')}
        />
      </div>
    </div>
  );
}

export function fiscalPayload(form: SupplierFiscalValues): Record<string, unknown> {
  return {
    codiceFiscale: form.codiceFiscale.trim() || undefined,
    regimeFiscale: form.regimeFiscale || undefined,
    ritenutaType: Number(form.ritenutaType) || 0,
    codiceDestinatario: form.codiceDestinatario.trim() || undefined,
    pec: form.pec.trim() || undefined,
    defaultExpenseAccountCode: form.defaultExpenseAccountCode || undefined,
  };
}

export const EMPTY_FISCAL_VALUES: SupplierFiscalValues = {
  codiceFiscale: '',
  regimeFiscale: '',
  ritenutaType: '0',
  codiceDestinatario: '',
  pec: '',
  defaultExpenseAccountCode: '',
};
