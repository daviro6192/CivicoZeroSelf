'use client';

import { type ReactElement } from 'react';
import { Building2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { IbanListEditor } from '@/components/shared/iban-list-editor';

export interface RequestForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  codiceFiscale: string;
  unitLabel: string;
  notes: string;
  ibans: { iban: string; label?: string }[];
}

export interface BuildingInfo {
  name: string;
  address: string;
  city: string;
  cap: string;
}

export function BuildingHeader({ info }: { info: BuildingInfo }): ReactElement {
  return (
    <div className="rounded-lg border bg-muted/40 p-4 mb-6 flex items-start gap-3">
      <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
        <Building2 className="h-5 w-5 text-primary" aria-hidden />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Stai richiedendo l&apos;accesso a</p>
        <p className="font-semibold">{info.name}</p>
        <p className="text-sm text-muted-foreground">
          {info.address}, {info.cap} {info.city}
        </p>
      </div>
    </div>
  );
}

export function LoadingPanel(): ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-hidden />
      <p className="text-sm text-muted-foreground mt-3">Verifica del codice in corso...</p>
    </div>
  );
}

export function ErrorPanel({ message }: { message: string }): ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
        <AlertCircle className="h-6 w-6 text-destructive" aria-hidden />
      </div>
      <h2 className="text-xl font-semibold mb-2">QR non valido</h2>
      <p className="text-sm text-muted-foreground max-w-sm">{message}</p>
    </div>
  );
}

export function SuccessPanel({ buildingName }: { buildingName: string }): ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
        <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden />
      </div>
      <h2 className="text-xl font-semibold mb-2">Richiesta inviata</h2>
      <p className="text-sm text-muted-foreground max-w-sm">
        L&apos;amministratore di {buildingName} ha ricevuto la tua richiesta. Riceverai una email non appena verrà
        approvata.
      </p>
    </div>
  );
}

interface FormFieldsProps {
  form: RequestForm;
  onChange: <K extends keyof RequestForm>(key: K, value: RequestForm[K]) => void;
  disabled: boolean;
}

export function RequestFormFields({ form, onChange, disabled }: FormFieldsProps): ReactElement {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField
          label="Nome"
          id="rf-first"
          type="text"
          value={form.firstName}
          onChange={(e) => {
            onChange('firstName', e.target.value);
          }}
          disabled={disabled}
          maxLength={50}
          autoComplete="given-name"
          inputMode="text"
        />
        <TextField
          label="Cognome"
          id="rf-last"
          type="text"
          value={form.lastName}
          onChange={(e) => {
            onChange('lastName', e.target.value);
          }}
          disabled={disabled}
          maxLength={50}
          autoComplete="family-name"
          inputMode="text"
        />
      </div>
      <TextField
        label="Email"
        id="rf-email"
        type="email"
        value={form.email}
        onChange={(e) => {
          onChange('email', e.target.value);
        }}
        disabled={disabled}
        autoComplete="email"
        inputMode="email"
      />
      <TextField
        label="Telefono"
        id="rf-phone"
        type="tel"
        value={form.phone}
        onChange={(e) => {
          onChange('phone', e.target.value);
        }}
        disabled={disabled}
        placeholder="+39 333 1234567"
        autoComplete="tel"
        inputMode="tel"
      />
      <TextField
        label="Codice fiscale"
        id="rf-cf"
        type="text"
        value={form.codiceFiscale}
        onChange={(e) => {
          onChange('codiceFiscale', e.target.value.toUpperCase());
        }}
        disabled={disabled}
        maxLength={16}
        placeholder="Opzionale"
        autoComplete="off"
        inputMode="text"
      />
      <TextField
        label="Unità o interno"
        id="rf-unit"
        type="text"
        value={form.unitLabel}
        onChange={(e) => {
          onChange('unitLabel', e.target.value);
        }}
        disabled={disabled}
        maxLength={100}
        placeholder="Es. Scala A interno 5"
        autoComplete="off"
        inputMode="text"
      />
      <TextField
        label="Note"
        id="rf-notes"
        type="text"
        value={form.notes}
        onChange={(e) => {
          onChange('notes', e.target.value);
        }}
        disabled={disabled}
        maxLength={500}
        placeholder="Opzionale"
        autoComplete="off"
        inputMode="text"
      />
      <IbanListEditor
        values={form.ibans}
        onChange={(next) => {
          onChange('ibans', next);
        }}
        helperText="Aggiungi i tuoi IBAN (opzionali) per facilitare la riconciliazione dei pagamenti da parte dell'amministratore."
      />
    </div>
  );
}

export function SubmitButton({ disabled, submitting }: { disabled: boolean; submitting: boolean }): ReactElement {
  return (
    <Button type="submit" disabled={disabled} className="w-full mt-6">
      {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden /> : null}
      Invia richiesta
    </Button>
  );
}
