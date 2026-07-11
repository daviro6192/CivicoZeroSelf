'use client';

import { type ReactElement } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useAuth, getDashboardPath } from '@/context/auth-context';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error: _error, reset }: ErrorProps): ReactElement {
  const { user } = useAuth();
  const homeHref = user ? getDashboardPath(user.role) : '/';
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="h-20 w-20 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="h-10 w-10 text-destructive" />
        </div>
        <h1 className="text-3xl font-bold mb-3">Qualcosa e andato storto</h1>
        <p className="text-muted-foreground mb-8">
          Si e verificato un errore imprevisto. Riprova o torna alla pagina principale.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button size="lg" className="gap-2" onClick={reset}>
            <RefreshCw className="h-4 w-4" />
            Riprova
          </Button>
          <Link href={homeHref}>
            <Button variant="outline" size="lg" className="gap-2">
              <Home className="h-4 w-4" />
              Torna alla home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
