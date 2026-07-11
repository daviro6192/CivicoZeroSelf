'use client';

import { type ReactElement, useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { api, ApiClientError } from '@/lib/api-client';
import { useAuth, getDashboardPath } from '@/context/auth-context';
import { Button } from '@/components/ui/button';

type Status = 'pending' | 'success' | 'error';

function CancelDeletionContent(): ReactElement {
  const searchParams = useSearchParams();
  const auth = useAuth();
  const id = searchParams.get('id') ?? '';
  const [status, setStatus] = useState<Status>('pending');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (auth.isLoading) {
      return;
    }
    if (!auth.user) {
      window.location.href = `/login?redirect=/account/cancellazione/annulla?id=${encodeURIComponent(id)}`;
      return;
    }
    if (!id) {
      setStatus('error');
      setErrorMsg('Identificativo richiesta non valido.');
      return;
    }
    void api(`/gdpr/deletion/${id}`, { method: 'DELETE' })
      .then(() => {
        setStatus('success');
      })
      .catch((err: unknown) => {
        setStatus('error');
        setErrorMsg(err instanceof ApiClientError ? err.message : 'Impossibile annullare la richiesta.');
      });
  }, [auth.isLoading, auth.user, id]);

  if (status === 'pending') {
    return (
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Annullamento richiesta in corso...</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center gap-4 text-center max-w-md">
        <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        <h1 className="text-2xl font-bold">Richiesta annullata</h1>
        <p className="text-sm text-muted-foreground">
          La richiesta di cancellazione del tuo account è stata annullata. Puoi continuare a usare CivicoZero
          normalmente.
        </p>
        <Link href={getDashboardPath(auth.user?.role ?? 'condomino')}>
          <Button size="lg">Torna alla dashboard</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center max-w-md">
      <AlertCircle className="h-12 w-12 text-destructive" />
      <h1 className="text-2xl font-bold">Impossibile annullare</h1>
      <p className="text-sm text-muted-foreground">{errorMsg}</p>
      <Link href={getDashboardPath(auth.user?.role ?? 'condomino')}>
        <Button size="lg" variant="outline">
          Torna alla dashboard
        </Button>
      </Link>
    </div>
  );
}

export default function CancelDeletionPage(): ReactElement {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <Suspense
        fallback={
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <CancelDeletionContent />
      </Suspense>
    </div>
  );
}
