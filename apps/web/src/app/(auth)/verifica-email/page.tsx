'use client';

import { type ReactElement, useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, Loader2, AlertTriangle, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { api, ApiClientError } from '@/lib/api-client';

type VerifyState = 'loading' | 'success' | 'invalid' | 'no-token';

function useVerify(): VerifyState {
  const params = useSearchParams();
  const [state, setState] = useState<VerifyState>('loading');

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setState('no-token');
      return;
    }
    void api('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then(() => {
        setState('success');
      })
      .catch((err: unknown) => {
        if (err instanceof ApiClientError && err.code === 'EMAIL_VERIFY_TOKEN_EXPIRED') {
          setState('invalid');
        } else {
          setState('invalid');
        }
      });
  }, [params]);

  return state;
}

function VerifyContent(): ReactElement {
  const state = useVerify();
  if (state === 'loading') {
    return (
      <div className="flex flex-col items-center gap-3 py-6">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Verifica in corso...</p>
      </div>
    );
  }
  if (state === 'success') {
    return <SuccessView />;
  }
  if (state === 'no-token') {
    return <NoTokenView />;
  }
  return <InvalidView />;
}

function SuccessView(): ReactElement {
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
        <CheckCircle className="h-8 w-8 text-emerald-500" />
      </div>
      <p className="text-sm text-center text-muted-foreground">
        Email confermata correttamente. Ora puoi accedere al tuo account.
      </p>
      <Link href="/login" className="w-full">
        <Button size="lg" className="w-full">
          Vai al login
        </Button>
      </Link>
    </div>
  );
}

function InvalidView(): ReactElement {
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <p className="text-sm text-center text-muted-foreground">
        Il link di conferma non è valido o è scaduto. Accedi e richiedi un nuovo link dal tuo profilo.
      </p>
      <Link href="/login" className="w-full">
        <Button size="lg" variant="outline" className="w-full">
          Vai al login
        </Button>
      </Link>
    </div>
  );
}

function NoTokenView(): ReactElement {
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
        <Mail className="h-8 w-8 text-muted-foreground" />
      </div>
      <p className="text-sm text-center text-muted-foreground">
        Apri il link di conferma che ti abbiamo inviato per email.
      </p>
    </div>
  );
}

export default function VerifyEmailPage(): ReactElement {
  return (
    <AuthSplitShell>
      <div className="mb-6">
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Conferma email</h2>
        <p className="text-sm text-muted-foreground mt-1.5">Stiamo verificando il tuo indirizzo</p>
      </div>
      <Suspense
        fallback={
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <VerifyContent />
      </Suspense>
    </AuthSplitShell>
  );
}
