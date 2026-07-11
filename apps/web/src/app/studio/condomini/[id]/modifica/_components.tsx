'use client';

import { type ReactElement, type SyntheticEvent, useState, useEffect, useCallback } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import { CF_PATTERN, NAME_MAX, NAME_MIN, PHONE_PATTERN } from '@/lib/validators';

import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';
import { DatePicker } from '@/components/ui/date-picker';
import { IbanListEditor } from '@/components/shared/iban-list-editor';
interface UnitOption {
  id: string;
  number: string;
  floor: number;
  type: string;
  // proprietario corrente dell'unita (titolo 'proprietario'), se presente
  ownerCondominoId?: string;
  ownerName?: string;
}

interface UnitApiItem {
  id: string;
  number: string;
  floor: number;
  type: string;
  condomini?: { condominoId: string; condominoName: string; titolo: string }[];
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

export function useUnitsForBuilding(buildingId: string): UnitOption[] {
  const [units, setUnits] = useState<UnitOption[]>([]);

  const load = useCallback(async () => {
    if (!buildingId) {
      setUnits([]);
      return;
    }
    try {
      const res = await api<PaginatedResponse<UnitApiItem>>(`/units?buildingId=${buildingId}&limit=100`);
      setUnits(
        res.data.map((u) => {
          const owner = u.condomini?.find((c) => c.titolo === 'proprietario');
          return {
            id: u.id,
            number: u.number,
            floor: u.floor,
            type: u.type,
            ownerCondominoId: owner?.condominoId,
            ownerName: owner?.condominoName,
          };
        }),
      );
    } catch {}
  }, [buildingId]);

  useEffect(() => {
    void load();
  }, [load]);

  return units;
}

export interface CondominoForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  codiceFiscale: string;
  dateOfBirth: string;
  placeOfBirth: string;
  residenza: string;
  sharingMethod: 'email' | 'cartaceo';
  buildingId: string;
  unitIds: string[];
  // unita in cui il condomino e principale del suo gruppo: preservato al salvataggio
  mainUnitIds: string[];
  titolo: string;
  ibans: { iban: string; label?: string }[];
}

interface EditFormProps {
  form: CondominoForm;
  setForm: React.Dispatch<React.SetStateAction<CondominoForm>>;
  buildings: { id: string; name: string }[];
  units: UnitOption[];
  currentCondominoId: string;
  onChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: SyntheticEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  saving: boolean;
  originalEmail: string;
  emailChangeConfirmed: boolean;
  onEmailChangeConfirmedChange: (next: boolean) => void;
}

function unitButtonStyle(selected: boolean, taken: boolean): string {
  if (selected) {
    return 'bg-primary/10 border-primary text-primary font-medium';
  }
  if (taken) {
    return 'bg-muted/50 border-muted text-muted-foreground cursor-not-allowed opacity-50';
  }
  return 'bg-background border-border hover:border-primary/50';
}

function toggleUnit(unitIds: string[], unitId: string): string[] {
  return unitIds.includes(unitId) ? unitIds.filter((id) => id !== unitId) : [...unitIds, unitId];
}

export function CondominoEditForm(props: EditFormProps): ReactElement {
  const {
    form,
    setForm,
    buildings,
    units,
    currentCondominoId,
    onChange,
    onSubmit,
    onCancel,
    saving,
    originalEmail,
    emailChangeConfirmed,
    onEmailChangeConfirmedChange,
  } = props;
  const emailChanged = form.email.trim() !== originalEmail.trim();
  const submitDisabled = saving || (emailChanged && !emailChangeConfirmed);
  return (
    <Card className="max-w-2xl mx-auto">
      <CardContent className="pt-6">
        <form noValidate onSubmit={onSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <TextField
              label="Nome"
              type="text"
              value={form.firstName}
              maxLength={NAME_MAX}
              minLength={NAME_MIN}
              onChange={onChange('firstName')}
              required
            />
            <TextField
              label="Cognome"
              type="text"
              value={form.lastName}
              maxLength={NAME_MAX}
              minLength={NAME_MIN}
              onChange={onChange('lastName')}
              required
            />
            <div className="md:col-span-2">
              <TextField label="Email" type="email" value={form.email} onChange={onChange('email')} required />
            </div>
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
              value={form.codiceFiscale}
              pattern={CF_PATTERN}
              onChange={onChange('codiceFiscale')}
            />
            <FormField label="Data di Nascita">
              <DatePicker
                value={form.dateOfBirth}
                onChange={(v) => {
                  setForm((p) => ({ ...p, dateOfBirth: v }));
                }}
              />
            </FormField>
            <TextField
              label="Luogo di Nascita"
              type="text"
              value={form.placeOfBirth}
              onChange={onChange('placeOfBirth')}
            />
            <TextField label="Residenza" type="text" value={form.residenza} onChange={onChange('residenza')} />
            <ComboSelect
              label="Metodo di condivisione"
              value={form.sharingMethod}
              onChange={(v) => {
                setForm((prev) => ({ ...prev, sharingMethod: v as 'email' | 'cartaceo' }));
              }}
              options={[
                { value: 'email', label: 'Email' },
                { value: 'cartaceo', label: 'Cartaceo (la mail parte comunque)' },
              ]}
            />
            <ComboSelect
              label="Titolo"
              value={form.titolo}
              onChange={(v) => {
                setForm((prev) => {
                  if (v !== 'proprietario') {
                    return { ...prev, titolo: v };
                  }
                  // diventando proprietario, deseleziona le unita gia di proprieta di un altro
                  // condomino: non si puo essere un secondo proprietario sulla stessa unita.
                  const takenByOthers = new Set(
                    units
                      .filter((u) => u.ownerCondominoId && u.ownerCondominoId !== currentCondominoId)
                      .map((u) => u.id),
                  );
                  return { ...prev, titolo: v, unitIds: prev.unitIds.filter((uid) => !takenByOthers.has(uid)) };
                });
              }}
              options={[
                { value: 'proprietario', label: 'Proprietario' },
                { value: 'comproprietario', label: 'Comproprietario' },
                { value: 'nudo_proprietario', label: 'Nudo proprietario' },
                { value: 'usufruttuario', label: 'Usufruttuario' },
                { value: 'affittuario', label: 'Affittuario' },
                { value: 'comodatario', label: 'Comodatario' },
              ]}
            />
            <div className="md:col-span-2">
              <ComboSelect
                label="Immobile"
                value={form.buildingId}
                onChange={(v) => {
                  setForm((prev) => ({ ...prev, buildingId: v, unitIds: [] }));
                }}
                options={buildings.map((b) => ({ value: b.id, label: b.name }))}
                searchable
                placeholder="Seleziona immobile"
              />
            </div>
          </div>

          {units.length > 0 && (
            <FormField label="Unità assegnate">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {units.map((u) => {
                  const selected = form.unitIds.includes(u.id);
                  // un'unita e bloccata solo se si sta assegnando un secondo proprietario diverso:
                  // i titoli non proprietari (affittuario, comodatario, usufruttuario, ...) possono
                  // sempre coesistere col proprietario esistente, e l'unita gia di proprieta del
                  // condomino in modifica resta selezionabile.
                  const taken =
                    form.titolo === 'proprietario' &&
                    !!u.ownerCondominoId &&
                    u.ownerCondominoId !== currentCondominoId &&
                    !selected;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      disabled={taken}
                      onClick={() => {
                        setForm((prev) => ({ ...prev, unitIds: toggleUnit(prev.unitIds, u.id) }));
                      }}
                      title={taken && u.ownerName ? `Già di proprietà di ${u.ownerName}` : undefined}
                      className={`p-2 rounded-lg border text-left text-sm transition-all ${unitButtonStyle(selected, taken)}`}
                    >
                      <div className="flex items-baseline gap-1">
                        <span className="font-mono">{u.number}</span>
                        <span className="text-xs text-muted-foreground">
                          P{u.floor} {u.type}
                        </span>
                      </div>
                      {taken && u.ownerName && (
                        <div className="text-xs text-muted-foreground truncate mt-0.5">{u.ownerName}</div>
                      )}
                    </button>
                  );
                })}
              </div>
            </FormField>
          )}

          {emailChanged && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 space-y-2">
              <p className="font-medium">Stai modificando l email del condomino</p>
              <p>
                L email e anche la credenziale di accesso. Cambiandola, da{' '}
                <span className="font-mono">{originalEmail}</span> a <span className="font-mono">{form.email}</span>, il
                condomino dovrà usare il nuovo indirizzo per accedere. Verra inviata una notifica sia al vecchio che al
                nuovo indirizzo.
              </p>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailChangeConfirmed}
                  onChange={(e) => {
                    onEmailChangeConfirmedChange(e.target.checked);
                  }}
                  className="mt-0.5"
                />
                <span>Confermo di voler cambiare l email del condomino</span>
              </label>
            </div>
          )}

          <IbanListEditor
            values={form.ibans}
            onChange={(next) => {
              setForm((p) => ({ ...p, ibans: next }));
            }}
            helperText="Gestisci gli IBAN del condomino con etichetta opzionale per riconciliazione pagamenti."
          />

          <div className="flex items-center gap-3 pt-4">
            <Button type="submit" disabled={submitDisabled}>
              {saving ? 'Salvataggio...' : 'Salva Modifiche'}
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
