'use client';

import { type ReactElement, type ReactNode, type ChangeEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import type { UnitResponseDto } from '@civicozero/shared/dto/units';
import type { CondominoSummaryDto } from '@civicozero/shared/dto/condomini';
import { CF_PATTERN, NAME_MAX, NAME_MIN, PHONE_PATTERN } from '@/lib/validators';

import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';
export interface InlineCondomino {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  codiceFiscale: string;
}

export const EMPTY_INLINE: InlineCondomino = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  codiceFiscale: '',
};

export function Field({ label, children }: { label: string; children: ReactNode }): ReactElement {
  return (
    <div>
      <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-sm font-medium mt-1">{children}</p>
    </div>
  );
}

export function CurrentOwnerCard({ unit }: { unit: UnitResponseDto }): ReactElement {
  const currentNames = unit.condomini.map((uc) => `${uc.condominoName} (${uc.titolo})`).join(', ') || 'Nessuno';
  return (
    <Card>
      <CardHeader>
        <CardTitle>Situazione attuale</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Unità">{unit.number}</Field>
        <Field label="Piano">{String(unit.floor)}</Field>
        <Field label="Millesimi">{String(unit.millesimi)}</Field>
        <Field label="Titolari attuali">{currentNames}</Field>
      </CardContent>
    </Card>
  );
}

export function ExistingCondominoSelect({
  candidates,
  value,
  onChange,
}: {
  candidates: CondominoSummaryDto[];
  value: string;
  onChange: (id: string) => void;
}): ReactElement {
  return (
    <FormField label="Nuovo proprietario">
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue placeholder="Seleziona un condomino" />
        </SelectTrigger>
        <SelectContent>
          {candidates.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {`${c.firstName} ${c.lastName}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

type InlineFieldKey = keyof InlineCondomino;

function makeInlineHandler(
  key: InlineFieldKey,
  onChange: (updater: (prev: InlineCondomino) => InlineCondomino) => void,
): (e: ChangeEvent<HTMLInputElement>) => void {
  return (e) => {
    onChange((prev) => ({ ...prev, [key]: e.target.value }));
  };
}

export function InlineCondominoFields({
  value,
  onChange,
}: {
  value: InlineCondomino;
  onChange: (updater: (prev: InlineCondomino) => InlineCondomino) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <TextField
        label="Nome"
        type="text"
        id="firstName"
        value={value.firstName}
        maxLength={NAME_MAX}
        minLength={NAME_MIN}
        onChange={makeInlineHandler('firstName', onChange)}
        required
      />
      <TextField
        label="Cognome"
        type="text"
        id="lastName"
        value={value.lastName}
        maxLength={NAME_MAX}
        minLength={NAME_MIN}
        onChange={makeInlineHandler('lastName', onChange)}
        required
      />
      <TextField
        label="Email"
        type="email"
        id="email"
        value={value.email}
        onChange={makeInlineHandler('email', onChange)}
        required
      />
      <TextField
        label="Telefono"
        type="tel"
        id="phone"
        value={value.phone}
        pattern={PHONE_PATTERN}
        onChange={makeInlineHandler('phone', onChange)}
      />
      <TextField
        label="Codice fiscale"
        type="text"
        id="codiceFiscale"
        value={value.codiceFiscale}
        pattern={CF_PATTERN}
        onChange={makeInlineHandler('codiceFiscale', onChange)}
      />
    </div>
  );
}
