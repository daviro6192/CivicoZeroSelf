import { type ReactElement } from 'react';
import { ComboSelect } from '@/components/ui/combo-select';
import { BUILDING_NAME_MAX, BUILDING_NAME_MIN, CAP_PATTERN, IBAN_PATTERN, PIVA_PATTERN } from '@/lib/validators';

import { TextField } from '@/components/ui/text-field';
import { ComuneAutocomplete, type ComuneSelection } from '@/components/shared/comune-autocomplete';
interface BuildingForm {
  name: string;
  address: string;
  city: string;
  cap: string;
  province: string;
  cf: string;
  iban: string;
  floors: string;
  units: string;
  elevator: string;
  heating: string;
  yearBuilt: string;
}

export interface BuildingFormFieldsProps {
  form: BuildingForm;
  onChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSelectChange: (field: string, value: string) => void;
  onComuneSelect?: (sel: ComuneSelection) => void;
  errors?: Record<string, string>;
  showUnitsCount?: boolean;
}

export function BuildingFormFields({
  form,
  onChange,
  onSelectChange,
  onComuneSelect,
  errors = {},
  showUnitsCount = true,
}: BuildingFormFieldsProps): ReactElement {
  return (
    <>
      <div>
        <h3 className="text-sm font-semibold mb-4">Anagrafica</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <TextField
            label="Nome Condominio"
            type="text"
            id="name"
            value={form.name}
            placeholder="Es. Condominio Via Roma 15"
            maxLength={BUILDING_NAME_MAX}
            minLength={BUILDING_NAME_MIN}
            onChange={onChange('name')}
            required
            externalError={errors.name}
          />
          <TextField
            label="Indirizzo"
            type="text"
            id="address"
            value={form.address}
            placeholder="Via, numero civico"
            onChange={onChange('address')}
            required
            externalError={errors.address}
          />
          <ComuneAutocomplete
            id="city"
            value={form.city}
            onChange={(v) => {
              onSelectChange('city', v);
            }}
            onSelect={(sel) => {
              onSelectChange('city', sel.city);
              onSelectChange('cap', sel.cap);
              onSelectChange('province', sel.province);
              onComuneSelect?.(sel);
            }}
            required
          />
          <TextField
            label="CAP"
            type="text"
            id="cap"
            value={form.cap}
            placeholder="Es. 20121"
            pattern={CAP_PATTERN}
            onChange={onChange('cap')}
            required
            externalError={errors.cap}
          />
          <TextField
            label="Provincia"
            type="text"
            id="province"
            value={form.province}
            placeholder="Es. MI"
            maxLength={2}
            onChange={onChange('province')}
          />
          <TextField
            label="Codice Fiscale Condominio"
            type="text"
            id="cf"
            value={form.cf}
            placeholder="12345678901"
            pattern={PIVA_PATTERN}
            onChange={onChange('cf')}
          />
          <TextField
            label="IBAN"
            type="text"
            id="iban"
            value={form.iban}
            placeholder="IT60X0542811101000000123456"
            pattern={IBAN_PATTERN}
            onChange={onChange('iban')}
          />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-4">Caratteristiche</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <TextField
            label="Numero Piani"
            type="number"
            id="floors"
            value={form.floors}
            placeholder="Es. 5"
            min={1}
            max={100}
            onChange={onChange('floors')}
            required
            externalError={errors.floors}
          />
          {showUnitsCount && (
            <TextField
              label="Numero Unità"
              type="number"
              id="units"
              value={form.units}
              placeholder="Es. 12"
              min={1}
              onChange={onChange('units')}
              required
              externalError={errors.units}
            />
          )}
          <ComboSelect
            label="Ascensore"
            value={form.elevator}
            onChange={(v) => {
              onSelectChange('elevator', v);
            }}
            options={[
              { value: 'si', label: 'Sì' },
              { value: 'no', label: 'No' },
            ]}
            placeholder="Seleziona"
            required
            error={errors.elevator}
          />
          <ComboSelect
            label="Riscaldamento"
            value={form.heating}
            onChange={(v) => {
              onSelectChange('heating', v);
            }}
            options={[
              { value: 'centralizzato', label: 'Centralizzato' },
              { value: 'autonomo', label: 'Autonomo' },
            ]}
            placeholder="Seleziona"
            required
            error={errors.heating}
          />
          <TextField
            label="Anno Costruzione"
            type="number"
            id="yearBuilt"
            value={form.yearBuilt}
            placeholder="Es. 1975"
            onChange={onChange('yearBuilt')}
          />
        </div>
      </div>
    </>
  );
}
