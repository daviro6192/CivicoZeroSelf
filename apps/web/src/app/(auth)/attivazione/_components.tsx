import { type ReactElement } from 'react';
import { QrCode, Keyboard, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/validators';

import { TextField } from '@/components/ui/text-field';
export function ScanStep({
  showManual,
  setShowManual,
  code,
  setCode,
  onActivate,
}: {
  showManual: boolean;
  setShowManual: (v: boolean) => void;
  code: string;
  setCode: (v: string) => void;
  onActivate: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}): ReactElement {
  return (
    <>
      {!showManual ? (
        <div className="flex flex-col items-center gap-6">
          <div className="w-48 h-48 mx-auto bg-foreground/90 rounded-xl flex items-center justify-center">
            <QrCode className="h-16 w-16 text-background" />
          </div>
          <p className="text-sm text-muted-foreground">Inquadra il QR code con la fotocamera</p>
          <button
            type="button"
            onClick={() => {
              setShowManual(true);
            }}
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline font-medium"
          >
            <Keyboard className="h-4 w-4" />
            Inserisci codice manualmente
          </button>
        </div>
      ) : (
        <form noValidate onSubmit={onActivate} className="space-y-4">
          <TextField
            label="Codice di attivazione"
            type="text"
            value={code}
            placeholder="Es. CZ-A1B2-C3D4-E5F6"
            onChange={(e) => {
              setCode(e.target.value);
            }}
            required
          />
          <Button type="submit" size="lg" className="w-full">
            <QrCode className="h-4 w-4 mr-2" />
            Attiva
          </Button>
          <button
            type="button"
            onClick={() => {
              setShowManual(false);
            }}
            className="text-sm text-primary hover:underline text-center w-full block"
          >
            Torna alla scansione QR
          </button>
        </form>
      )}
    </>
  );
}

interface ActivationInfoSummary {
  firstName: string;
  lastName: string;
  buildingName?: string;
}

export function PasswordStep({
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  acceptPrivacyPolicy,
  setAcceptPrivacyPolicy,
  acceptTerms,
  setAcceptTerms,
  onSubmit,
  isSubmitting = false,
  activationInfo,
}: {
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  acceptPrivacyPolicy: boolean;
  setAcceptPrivacyPolicy: (v: boolean) => void;
  acceptTerms: boolean;
  setAcceptTerms: (v: boolean) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  isSubmitting?: boolean;
  activationInfo?: ActivationInfoSummary | null;
}): ReactElement {
  return (
    <>
      {activationInfo && (
        <div className="p-3 rounded-xl bg-primary/5 text-sm text-center mb-4">
          Benvenuto,{' '}
          <strong>
            {activationInfo.firstName} {activationInfo.lastName}
          </strong>
          {activationInfo.buildingName && (
            <>
              <br />
              <span className="text-xs text-muted-foreground">{activationInfo.buildingName.trim()}</span>
            </>
          )}
        </div>
      )}
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <TextField
          label="Password"
          type="password"
          value={password}
          placeholder={`Minimo ${String(PASSWORD_MIN)} caratteri`}
          maxLength={PASSWORD_MAX}
          minLength={PASSWORD_MIN}
          onChange={(e) => {
            setPassword(e.target.value);
          }}
          required
        />
        <TextField
          label="Conferma password"
          type="password"
          value={confirmPassword}
          placeholder="Ripeti la password"
          maxLength={PASSWORD_MAX}
          minLength={PASSWORD_MIN}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
          }}
          required
        />

        <div className="space-y-3 pt-2">
          <div className="flex items-start gap-2">
            <Checkbox
              id="activate-privacy"
              checked={acceptPrivacyPolicy}
              onCheckedChange={(v) => {
                setAcceptPrivacyPolicy(v === true);
              }}
            />
            <label
              htmlFor="activate-privacy"
              className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
              onClick={(e) => {
                e.preventDefault();
                setAcceptPrivacyPolicy(!acceptPrivacyPolicy);
              }}
            >
              Ho letto e accetto la <span className="text-primary underline">Privacy Policy</span> ai sensi del GDPR
              (Reg. UE 2016/679). *
            </label>
          </div>
          <div className="flex items-start gap-2">
            <Checkbox
              id="activate-terms"
              checked={acceptTerms}
              onCheckedChange={(v) => {
                setAcceptTerms(v === true);
              }}
            />
            <label
              htmlFor="activate-terms"
              className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
              onClick={(e) => {
                e.preventDefault();
                setAcceptTerms(!acceptTerms);
              }}
            >
              Accetto i <span className="text-primary underline">Termini di Servizio</span>. *
            </label>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full gap-2"
          disabled={
            password.length < PASSWORD_MIN ||
            password.length > PASSWORD_MAX ||
            password !== confirmPassword ||
            !acceptPrivacyPolicy ||
            !acceptTerms ||
            isSubmitting
          }
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Attivazione in corso...
            </>
          ) : (
            <>
              Continua <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </>
  );
}
