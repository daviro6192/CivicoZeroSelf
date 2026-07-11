import { type ReactElement } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { NAME_MAX, NAME_MIN, PASSWORD_MAX, PASSWORD_MIN, STUDIO_NAME_MAX, STUDIO_NAME_MIN } from '@/lib/validators';

interface RegistrationForm {
  studioName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

interface GdprState {
  acceptPrivacyPolicy: boolean;
  acceptTerms: boolean;
  acceptMarketing: boolean;
}

export const STEP_LABELS = ['Studio', 'Amministratore', 'Sicurezza'] as const;

interface StudioStepProps {
  form: RegistrationForm;
  onUpdate: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function StudioStep({ form, onUpdate }: StudioStepProps): ReactElement {
  return (
    <StepShell title="Inizia dallo studio" subtitle="Come si chiama lo studio di amministrazione?">
      <FieldFull label="Nome studio" required>
        <Input
          autoFocus
          placeholder="Studio Bianchi Amministrazioni"
          value={form.studioName}
          onChange={onUpdate('studioName')}
          minLength={STUDIO_NAME_MIN}
          maxLength={STUDIO_NAME_MAX}
          required
        />
      </FieldFull>
    </StepShell>
  );
}

interface AdminStepProps {
  form: RegistrationForm;
  onUpdate: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function AdminStep({ form, onUpdate }: AdminStepProps): ReactElement {
  return (
    <StepShell title="Le tue informazioni" subtitle="Sei l'amministratore principale dello studio.">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldFull label="Nome" required>
          <Input
            autoFocus
            placeholder="Marco"
            value={form.firstName}
            onChange={onUpdate('firstName')}
            minLength={NAME_MIN}
            maxLength={NAME_MAX}
            required
          />
        </FieldFull>
        <FieldFull label="Cognome" required>
          <Input
            placeholder="Bianchi"
            value={form.lastName}
            onChange={onUpdate('lastName')}
            minLength={NAME_MIN}
            maxLength={NAME_MAX}
            required
          />
        </FieldFull>
      </div>
      <FieldFull label="Email" required>
        <Input
          type="email"
          placeholder="marco@studiobianchi.it"
          value={form.email}
          onChange={onUpdate('email')}
          required
        />
      </FieldFull>
      <FieldFull label="Telefono" required>
        <Input
          type="tel"
          placeholder="+39 02 1234567"
          value={form.phone}
          onChange={onUpdate('phone')}
          pattern="^\+?[\d\s-]{7,15}$"
          required
        />
      </FieldFull>
    </StepShell>
  );
}

interface SecurityStepProps {
  form: RegistrationForm;
  gdpr: GdprState;
  onUpdate: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  onGdprChange: (field: keyof GdprState, value: boolean) => void;
}

export function SecurityStep({ form, gdpr, onUpdate, onGdprChange }: SecurityStepProps): ReactElement {
  return (
    <StepShell title="Imposta la sicurezza" subtitle="Scegli una password robusta e accetta le condizioni.">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldFull label="Password" required>
          <Input
            autoFocus
            type="password"
            placeholder={`Minimo ${String(PASSWORD_MIN)} caratteri`}
            value={form.password}
            onChange={onUpdate('password')}
            minLength={PASSWORD_MIN}
            maxLength={PASSWORD_MAX}
            required
          />
        </FieldFull>
        <FieldFull label="Conferma password" required>
          <Input
            type="password"
            placeholder="Ripeti la password"
            value={form.confirmPassword}
            onChange={onUpdate('confirmPassword')}
            minLength={PASSWORD_MIN}
            maxLength={PASSWORD_MAX}
            required
          />
        </FieldFull>
      </div>
      <GdprBlock gdpr={gdpr} onGdprChange={onGdprChange} />
    </StepShell>
  );
}

function StepShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}): ReactElement {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function FieldFull({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}): ReactElement {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
    </div>
  );
}

function GdprBlock({
  gdpr,
  onGdprChange,
}: {
  gdpr: GdprState;
  onGdprChange: (field: keyof GdprState, value: boolean) => void;
}): ReactElement {
  return (
    <div className="space-y-3 pt-2">
      <GdprCheckbox
        id="privacy"
        checked={gdpr.acceptPrivacyPolicy}
        onChange={(v) => {
          onGdprChange('acceptPrivacyPolicy', v);
        }}
      >
        Ho letto e accetto la{' '}
        <a href="/privacy" target="_blank" className="text-primary underline">
          Privacy Policy
        </a>{' '}
        ai sensi del GDPR (Reg. UE 2016/679). <span className="text-destructive">*</span>
      </GdprCheckbox>
      <GdprCheckbox
        id="terms"
        checked={gdpr.acceptTerms}
        onChange={(v) => {
          onGdprChange('acceptTerms', v);
        }}
      >
        Accetto i{' '}
        <a href="/termini" target="_blank" className="text-primary underline">
          Termini di Servizio
        </a>
        . <span className="text-destructive">*</span>
      </GdprCheckbox>
      <GdprCheckbox
        id="marketing"
        checked={gdpr.acceptMarketing}
        onChange={(v) => {
          onGdprChange('acceptMarketing', v);
        }}
      >
        Acconsento a ricevere comunicazioni promozionali e aggiornamenti via email (facoltativo).
      </GdprCheckbox>
    </div>
  );
}

function GdprCheckbox({
  id,
  checked,
  onChange,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
}): ReactElement {
  return (
    <div className="flex items-start gap-2.5">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(v) => {
          onChange(v === true);
        }}
        className="mt-0.5"
      />
      <label htmlFor={id} className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
        {children}
      </label>
    </div>
  );
}

export type { RegistrationForm, GdprState };
