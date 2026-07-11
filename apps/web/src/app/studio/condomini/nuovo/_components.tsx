import { type ReactElement } from 'react';
import { Send, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ComboSelect } from '@/components/ui/combo-select';
import { CF_PATTERN, NAME_MAX, NAME_MIN, PHONE_PATTERN } from '@/lib/validators';

import { TextField } from '@/components/ui/text-field';
interface FormState {
  name: string;
  surname: string;
  email: string;
  phone: string;
  cf: string;
  buildingId: string;
  unitId: string;
  role: string;
  sendInvite: boolean;
  ibans: { iban: string; label?: string }[];
}

interface BuildingOption {
  id: string;
  name: string;
}

interface UnitOption {
  id: string;
  buildingId: string;
  floor: number;
  number: string;
  type: string;
}

export function PersonalFields({
  form,
  onChange,
}: {
  form: FormState;
  onChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <TextField
        label="Nome"
        type="text"
        value={form.name}
        placeholder="Es. Giuseppe"
        maxLength={NAME_MAX}
        minLength={NAME_MIN}
        onChange={onChange('name')}
        required
      />
      <TextField
        label="Cognome"
        type="text"
        value={form.surname}
        placeholder="Es. Rossi"
        maxLength={NAME_MAX}
        minLength={NAME_MIN}
        onChange={onChange('surname')}
        required
      />
      <TextField
        label="Email"
        type="email"
        value={form.email}
        placeholder="giuseppe.rossi@email.it"
        onChange={onChange('email')}
        required
      />
      <TextField
        label="Telefono"
        type="tel"
        value={form.phone}
        placeholder="+39 333 1234567"
        pattern={PHONE_PATTERN}
        onChange={onChange('phone')}
      />
      <TextField
        label="Codice Fiscale"
        type="text"
        value={form.cf}
        placeholder="RSSGPP80A01H501Z"
        pattern={CF_PATTERN}
        onChange={onChange('cf')}
      />
    </div>
  );
}

export function BuildingAssignment({
  form,
  setForm,
  buildings,
  units,
}: {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  buildings: BuildingOption[];
  units: UnitOption[];
}): ReactElement {
  const buildingUnits = units.filter((u) => u.buildingId === form.buildingId);
  return (
    <div className="border-t pt-6">
      <h4 className="text-sm font-semibold mb-4">Assegnazione Immobile</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ComboSelect
          label="Immobile"
          value={form.buildingId}
          onChange={(v) => {
            setForm((p) => ({ ...p, buildingId: v, unitId: '' }));
          }}
          options={buildings.map((b) => ({ value: b.id, label: b.name }))}
          searchable
          placeholder="Seleziona immobile"
        />
        <ComboSelect
          label="Unità Immobiliare"
          value={form.unitId}
          onChange={(v) => {
            setForm((p) => ({ ...p, unitId: v }));
          }}
          options={buildingUnits.map((u) => ({
            value: u.id,
            label: `${u.type} - Piano ${String(u.floor)}, ${u.number}`,
          }))}
          searchable
          placeholder={form.buildingId ? 'Seleziona unità (opzionale)' : 'Prima seleziona immobile'}
          disabled={!form.buildingId}
        />
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        L&apos;unità è facoltativa e puoi assegnarla anche in un secondo momento. Finché il condomino non ha
        un&apos;unità non potrà accedere al portale Connect.
      </p>
    </div>
  );
}

export function InviteCheckbox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}): ReactElement {
  return (
    <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
      <div className="flex items-start gap-3">
        <Checkbox
          id="sendInvite"
          checked={checked}
          onCheckedChange={(v): void => {
            onChange(Boolean(v));
          }}
          className="mt-1"
        />
        <label htmlFor="sendInvite" className="cursor-pointer">
          <p className="text-sm font-medium">Invia invito al condomino</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Riceverà un&apos;email con il link di attivazione per accedere al portale Connect.
          </p>
        </label>
      </div>
    </div>
  );
}

export function FormActions({
  sendInvite,
  saving,
  onCancel,
}: {
  sendInvite: boolean;
  saving: boolean;
  onCancel: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 sm:gap-3 pt-4">
      <Button type="submit" disabled={saving} className="w-full sm:w-auto">
        {sendInvite ? (
          <>
            <Send className="h-4 w-4 mr-2" />
            {saving ? 'Salvataggio...' : 'Salva e Invia Invito'}
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4 mr-2" />
            {saving ? 'Salvataggio...' : 'Salva Condomino'}
          </>
        )}
      </Button>
      <Button type="button" variant="outline" onClick={onCancel} className="w-full sm:w-auto">
        Annulla
      </Button>
    </div>
  );
}
