'use client';

import { type ReactElement, useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, Loader2, AlertTriangle, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { api } from '@/lib/api-client';

type State = 'loading' | 'success' | 'invalid' | 'no-token';

function useConfirm(): State {
  const params = useSearchParams();
  const [state, setState] = useState<State>('loading');
  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setState('no-token');
      return;
    }
    void api('/auth/confirm-email-change', { method: 'POST', body: JSON.stringify({ token }) })
      .then(() => {
        setState('success');
      })
      .catch(() => {
        setState('invalid');
      });
  }, [params]);
  return state;
}

function Content(): ReactElement {
  const state = useConfirm();
  if (state === 'loading') {
    return (
      <div className="flex flex-col items-center gap-3 py-6">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Conferma in corso...</p>
      </div>
    );
  }
  if (state === 'success') {
    return (
      <div className="flex flex-col items-center gap-4 py-2">
        <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
          <CheckCircle className="h-8 w-8 text-emerald-500" />
        </div>
        <p className="text-sm text-center text-muted-foreground">
          Indirizzo email aggiornato. Da ora accedi con la nuova email.
        </p>
        <Link href="/login" className="w-full">
          <Button size="lg" className="w-full">
            Vai al login
          </Button>
        </Link>
      </div>
    );
  }
  if (state === 'no-token') {
    return (
      <div className="flex flex-col items-center gap-4 py-2">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
          <Mail className="h-8 w-8 text-muted-foreground" />
        </div>
        <p className="text-sm text-center text-muted-foreground">
          Apri il link che ti abbiamo inviato sulla nuova email.
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <p className="text-sm text-center text-muted-foreground">
        Il link non è valido o è scaduto. Richiedi un nuovo cambio email dal tuo profilo.
      </p>
      <Link href="/login" className="w-full">
        <Button size="lg" variant="outline" className="w-full">
          Vai al login
        </Button>
      </Link>
    </div>
  );
}

export default function ConfirmEmailChangePage(): ReactElement {
  return (
    <AuthSplitShell>
      <div className="mb-6">
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Cambio email</h2>
        <p className="text-sm text-muted-foreground mt-1.5">Stiamo confermando la nuova email</p>
      </div>
      <Suspense
        fallback={
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <Content />
      </Suspense>
    </AuthSplitShell>
  );
}
