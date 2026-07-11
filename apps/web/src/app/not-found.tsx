'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth, getDashboardPath } from '@/context/auth-context';

export default function NotFoundPage(): ReactElement {
  const { user } = useAuth();
  const homeHref = user ? getDashboardPath(user.role) : '/';
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="mb-8">
          <p className="text-8xl font-extrabold text-primary/20 font-mono">404</p>
        </div>
        <h1 className="text-3xl font-bold mb-3">Pagina non trovata</h1>
        <p className="text-muted-foreground mb-8">La pagina che stai cercando non esiste o è stata spostata.</p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href={homeHref}>
            <Button size="lg" className="gap-2">
              <Home className="h-4 w-4" />
              Torna alla home
            </Button>
          </Link>
          <Button
            variant="outline"
            size="lg"
            className="gap-2"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.history.back();
              }
            }}
          >
            <ArrowLeft className="h-4 w-4" />
            Torna indietro
          </Button>
        </div>
      </div>
    </div>
  );
}
