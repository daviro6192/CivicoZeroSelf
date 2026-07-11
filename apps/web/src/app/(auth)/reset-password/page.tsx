'use client';

import { type ReactElement, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Shield, CheckCircle, Loader2, AlertTriangle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { api, ApiClientError } from '@/lib/api-client';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/validators';

import { TextField } from '@/components/ui/text-field';
function InvalidTokenView(): ReactElement {
  const router = useRouter();
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center">
        <AlertTriangle className="h-8 w-8 text-amber-500" />
      </div>
      <h3 className="text-xl font-bold">Link non valido</h3>
      <p className="text-sm text-muted-foreground text-center">
        Il link di reset password non è valido o è scaduto. Richiedi un nuovo link di recupero.
      </p>
      <Button
        size="lg"
        className="w-full mt-2"
        onClick={() => {
          router.push('/recupera-password');
        }}
      >
        Richiedi nuovo link
      </Button>
    </div>
  );
}

function SuccessView(): ReactElement {
  const router = useRouter();
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
        <CheckCircle className="h-8 w-8 text-emerald-500" />
      </div>
      <h3 className="text-xl font-bold">Password reimpostata</h3>
      <p className="text-sm text-muted-foreground text-center">
        La tua password è stata aggiornata con successo. Puoi ora accedere con la nuova password.
      </p>
      <Button
        size="lg"
        className="w-full mt-2"
        onClick={() => {
          router.push('/login');
        }}
      >
        Vai al login
      </Button>
    </div>
  );
}

export default function ResetPasswordPage(): ReactElement {
  return (
    <AuthSplitShell>
      <Suspense
        fallback={
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <ResetPasswordContent />
      </Suspense>
    </AuthSplitShell>
  );
}

function ResetPasswordContent(): ReactElement {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [done, setDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValid = password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX && password === confirmPassword;

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiClientError) {
      } else {
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return <InvalidTokenView />;
  }
  if (done) {
    return <SuccessView />;
  }

  return (
    <ResetForm
      password={password}
      setPassword={setPassword}
      confirmPassword={confirmPassword}
      setConfirmPassword={setConfirmPassword}
      isValid={isValid}
      isSubmitting={isSubmitting}
      onSubmit={(e) => {
        void handleSubmit(e);
      }}
    />
  );
}

function ResetForm({
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  isValid,
  isSubmitting,
  onSubmit,
}: {
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  isValid: boolean;
  isSubmitting: boolean;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}): ReactElement {
  return (
    <>
      <div className="mb-6 flex items-start gap-4">
        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Shield className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Nuova password</h2>
          <p className="text-sm text-muted-foreground mt-1.5">Scegli una nuova password per il tuo account</p>
        </div>
      </div>
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <TextField
          label="Nuova password"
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

        <Button type="submit" size="lg" className="w-full mt-2" disabled={!isValid || isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {isSubmitting ? 'Reimpostazione in corso...' : 'Reimposta password'}
        </Button>
      </form>
    </>
  );
}
