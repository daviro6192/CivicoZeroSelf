'use client';

import { type ReactElement, useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { AuthStepIndicator } from '@/components/shared/auth-step-indicator';
import { api, ApiClientError, setAccessToken } from '@/lib/api-client';
import { useAuth, getDashboardPath } from '@/context/auth-context';
import { ScanStep, PasswordStep } from './_components';

type Step = 'scan' | 'password';

interface ActivateResponse {
  accessToken: string;
}

interface ActivationInfo {
  firstName: string;
  lastName: string;
  email: string;
  buildingName?: string;
}

const STEP_LABELS = ['Attivazione', 'Password'] as const;

export default function AttivazionePage(): ReactElement {
  return (
    <AuthSplitShell>
      <Suspense
        fallback={
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <AttivazioneContent />
      </Suspense>
    </AuthSplitShell>
  );
}

interface PasswordStepWrapperProps {
  activationInfo: ActivationInfo | null;
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  acceptPrivacyPolicy: boolean;
  setAcceptPrivacyPolicy: (v: boolean) => void;
  acceptTerms: boolean;
  setAcceptTerms: (v: boolean) => void;
  isSubmitting: boolean;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}

function ActivationHeading(): ReactElement {
  return (
    <div className="mb-6 flex items-start gap-4">
      <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Shield className="h-6 w-6 text-primary" />
      </div>
      <div>
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Imposta la password</h2>
        <p className="text-sm text-muted-foreground mt-1.5">Scegli una password sicura per il tuo account</p>
      </div>
    </div>
  );
}

function PasswordStepWrapper(props: PasswordStepWrapperProps): ReactElement {
  return (
    <>
      <ActivationHeading />
      <PasswordStep
        password={props.password}
        setPassword={props.setPassword}
        confirmPassword={props.confirmPassword}
        setConfirmPassword={props.setConfirmPassword}
        acceptPrivacyPolicy={props.acceptPrivacyPolicy}
        setAcceptPrivacyPolicy={props.setAcceptPrivacyPolicy}
        acceptTerms={props.acceptTerms}
        setAcceptTerms={props.setAcceptTerms}
        onSubmit={props.onSubmit}
        isSubmitting={props.isSubmitting}
        activationInfo={props.activationInfo}
      />
    </>
  );
}

function AttivazioneContent(): ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const tokenFromUrl = searchParams.get('token');

  const [step, setStep] = useState<Step>(tokenFromUrl ? 'password' : 'scan');
  const [code, setCode] = useState(tokenFromUrl ?? '');
  const [showManual, setShowManual] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptPrivacyPolicy, setAcceptPrivacyPolicy] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activationInfo, setActivationInfo] = useState<ActivationInfo | null>(null);

  useEffect(() => {
    if (step !== 'password' || !code) {
      return;
    }
    let cancelled = false;
    void api<ActivationInfo>(`/auth/activation-info/${encodeURIComponent(code)}`, { silent: true })
      .then((info) => {
        if (!cancelled) {
          setActivationInfo(info);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setActivationInfo(null);
        }
      });
    return (): void => {
      cancelled = true;
    };
  }, [step, code]);

  const currentStep = step === 'scan' ? 1 : 2;

  const handleActivate = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setStep('password');
  };

  const handlePasswordSubmit = async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await api<ActivateResponse>('/auth/activate', {
        method: 'POST',
        body: JSON.stringify({
          token: code,
          password,
          acceptPrivacyPolicy,
          acceptTerms,
        }),
      });
      setAccessToken(result.accessToken);
      await auth.refreshProfile();
      router.push(getDashboardPath(auth.user?.role ?? 'condomino'));
    } catch (err) {
      if (err instanceof ApiClientError) {
        toast.error(err.message);
      } else {
        toast.error("Errore durante l'attivazione");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="mb-8">
        <AuthStepIndicator steps={STEP_LABELS} current={currentStep} />
      </div>
      {step === 'scan' && (
        <>
          <div className="mb-6">
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Attiva il tuo account</h2>
            <p className="text-sm text-muted-foreground mt-1.5">
              Scansiona il QR code o inserisci il codice manualmente
            </p>
          </div>
          <ScanStep
            showManual={showManual}
            setShowManual={setShowManual}
            code={code}
            setCode={setCode}
            onActivate={handleActivate}
          />
        </>
      )}

      {step === 'password' && (
        <PasswordStepWrapper
          activationInfo={activationInfo}
          password={password}
          setPassword={setPassword}
          confirmPassword={confirmPassword}
          setConfirmPassword={setConfirmPassword}
          acceptPrivacyPolicy={acceptPrivacyPolicy}
          setAcceptPrivacyPolicy={setAcceptPrivacyPolicy}
          acceptTerms={acceptTerms}
          setAcceptTerms={setAcceptTerms}
          isSubmitting={isSubmitting}
          onSubmit={(e) => {
            void handlePasswordSubmit(e);
          }}
        />
      )}
    </>
  );
}
