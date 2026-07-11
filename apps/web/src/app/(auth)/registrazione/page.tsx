'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, Loader2, ArrowLeft, ArrowRight } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { AuthStepIndicator } from '@/components/shared/auth-step-indicator';
import { useAuth } from '@/context/auth-context';
import { ApiClientError } from '@/lib/api-client';

import { AdminStep, SecurityStep, STEP_LABELS, StudioStep, type GdprState, type RegistrationForm } from './_components';
import { validateStep, type StepNum } from './_helpers';

const INITIAL_FORM: RegistrationForm = {
  studioName: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
};

const INITIAL_GDPR: GdprState = {
  acceptPrivacyPolicy: false,
  acceptTerms: false,
  acceptMarketing: false,
};

interface RegistrationState {
  turnstileAttempt: number;
  form: RegistrationForm;
  gdpr: GdprState;
  turnstileToken: string;
  isSubmitting: boolean;
  step: StepNum;
}

interface RegistrationHandlers {
  state: RegistrationState;
  update: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  setGdpr: (field: keyof GdprState, value: boolean) => void;
  setTurnstileToken: (v: string) => void;
  next: () => void;
  back: () => void;
  submit: () => Promise<void>;
}

function useRegistrationHandlers(): RegistrationHandlers {
  const router = useRouter();
  const auth = useAuth();
  const [form, setForm] = useState(INITIAL_FORM);
  const [gdpr, setGdprState] = useState(INITIAL_GDPR);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<StepNum>(1);
  const [turnstileAttempt, setTurnstileAttempt] = useState(0);

  const update =
    (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement>): void => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const setGdpr = (field: keyof GdprState, value: boolean): void => {
    setGdprState((prev) => ({ ...prev, [field]: value }));
  };

  const next = (): void => {
    const error = validateStep(step, form, gdpr, turnstileToken);
    if (error) {
      toast.error(error);
      return;
    }
    if (step < 3) {
      setStep((step + 1) as StepNum);
    }
  };

  const back = (): void => {
    if (step > 1) {
      setStep((step - 1) as StepNum);
    }
  };

  const submit = async (): Promise<void> => {
    const error = validateStep(3, form, gdpr, turnstileToken);
    if (error) {
      toast.error(error);
      return;
    }
    setIsSubmitting(true);
    try {
      await auth.register({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        password: form.password,
        studioName: form.studioName,
        phone: form.phone,
        acceptPrivacyPolicy: gdpr.acceptPrivacyPolicy,
        acceptTerms: gdpr.acceptTerms,
        acceptMarketing: gdpr.acceptMarketing,
        turnstileToken,
      });
      await auth.refreshProfile();
      router.push('/scegli-piano');
    } catch (err: unknown) {
      if (err instanceof ApiClientError && err.code === 'EMAIL_ALREADY_REGISTERED_OTHER_ROLE') {
        sessionStorage.setItem(
          'upgradeRegistration',
          JSON.stringify({
            email: form.email,
            studioName: form.studioName,
            firstName: form.firstName,
            lastName: form.lastName,
          }),
        );
        router.push('/registrazione/upgrade');
        return;
      }
      setTurnstileToken('');
      setTurnstileAttempt((n) => n + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    state: { form, gdpr, turnstileToken, isSubmitting, step, turnstileAttempt },
    update,
    setGdpr,
    setTurnstileToken,
    next,
    back,
    submit,
  };
}

export default function RegistrazionePage(): ReactElement {
  const h = useRegistrationHandlers();
  const { state, update, setGdpr, setTurnstileToken, next, back, submit } = h;
  return (
    <AuthSplitShell>
      <div className="mb-6">
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Crea il tuo account</h2>
        <p className="text-sm text-muted-foreground mt-1.5">
          Inizia gratis con 1 immobile. Hai già un account?{' '}
          <Link href="/login" className="text-primary font-medium hover:underline">
            Accedi
          </Link>
        </p>
      </div>
      <div className="mb-8">
        <AuthStepIndicator steps={STEP_LABELS} current={state.step} />
      </div>
      <div className="space-y-6">
        <ActiveStep step={state.step} form={state.form} gdpr={state.gdpr} onUpdate={update} onGdprChange={setGdpr} />
        {state.step === 3 && <TurnstileBlock key={state.turnstileAttempt} onSuccess={setTurnstileToken} />}
        <StepNavigation
          step={state.step}
          isSubmitting={state.isSubmitting}
          onBack={back}
          onNext={next}
          onSubmit={() => {
            void submit();
          }}
        />
      </div>
    </AuthSplitShell>
  );
}

function ActiveStep({
  step,
  form,
  gdpr,
  onUpdate,
  onGdprChange,
}: {
  step: StepNum;
  form: RegistrationForm;
  gdpr: GdprState;
  onUpdate: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  onGdprChange: (field: keyof GdprState, value: boolean) => void;
}): ReactElement {
  if (step === 1) {
    return <StudioStep form={form} onUpdate={onUpdate} />;
  }
  if (step === 2) {
    return <AdminStep form={form} onUpdate={onUpdate} />;
  }
  return <SecurityStep form={form} gdpr={gdpr} onUpdate={onUpdate} onGdprChange={onGdprChange} />;
}

function StepNavigation({
  step,
  isSubmitting,
  onBack,
  onNext,
  onSubmit,
}: {
  step: StepNum;
  isSubmitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}): ReactElement {
  const isLast = step === 3;
  return (
    <div className="flex items-center justify-between gap-3 pt-2">
      <Button type="button" variant="outline" onClick={onBack} disabled={step === 1 || isSubmitting}>
        <ArrowLeft className="h-4 w-4 mr-1.5" />
        Indietro
      </Button>
      {isLast ? (
        <Button type="button" size="lg" onClick={onSubmit} disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
          {isSubmitting ? 'Registrazione...' : 'Crea il mio account'}
        </Button>
      ) : (
        <Button type="button" size="lg" onClick={onNext}>
          Avanti
          <ArrowRight className="h-4 w-4 ml-1.5" />
        </Button>
      )}
    </div>
  );
}

function TurnstileBlock({ onSuccess }: { onSuccess: (v: string) => void }): ReactElement | null {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!siteKey) {
    return null;
  }
  return (
    <div className="flex justify-center">
      <Turnstile
        siteKey={siteKey}
        onSuccess={onSuccess}
        onError={() => {
          toast.error('Verifica anti-bot fallita, riprova');
        }}
      />
    </div>
  );
}
