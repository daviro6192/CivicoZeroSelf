'use client';

import { type ReactElement, type ReactNode, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { OnboardingTour, type TourStep } from '@/components/shared/onboarding-tour';
import { BottomNav } from '@/components/layout/bottom-nav';
import { ConnectSidebar } from '@/components/layout/connect-sidebar';
import { BuildingSwitcher } from '@/components/layout/building-switcher';

const CONNECT_TOUR_STEPS: TourStep[] = [
  { target: '[data-tour="connect-header"]', title: 'Benvenuto', description: 'Benvenuto nel tuo portale condomino!' },
  {
    target: '[data-tour="bnav-home"]',
    title: 'Home',
    description: 'La tua pagina principale con le informazioni importanti.',
  },
  { target: '[data-tour="bnav-finanze"]', title: 'Finanze', description: 'Consulta le tue rate e i pagamenti.' },
  { target: '[data-tour="bnav-segnalazioni"]', title: 'Segnalazioni', description: 'Invia segnalazioni allo studio.' },
  { target: '[data-tour="bnav-documenti"]', title: 'Documenti', description: 'Accedi ai documenti condominiali.' },
];

const CONNECT_TOUR_DONE_KEY = 'connect-tour-done';

function useConnectTour(): { showTour: boolean; onTourComplete: () => void } {
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    if (!localStorage.getItem(CONNECT_TOUR_DONE_KEY)) {
      setShowTour(true);
    }
  }, []);

  const onTourComplete = useCallback((): void => {
    setShowTour(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CONNECT_TOUR_DONE_KEY, '1');
    }
  }, []);

  return { showTour, onTourComplete };
}

interface ConnectLayoutProps {
  children: ReactNode;
  userName?: string;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function ConnectLayout({ children, userName = 'Utente' }: ConnectLayoutProps): ReactElement {
  const firstName = userName.split(' ')[0] ?? 'Utente';
  const { showTour, onTourComplete } = useConnectTour();

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/5 to-muted/30">
      <ConnectSidebar />
      <div className="md:pl-[220px]">
        <header
          className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b md:hidden"
          data-tour="connect-header"
        >
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-2 h-16 px-4 sm:px-6">
            <Link
              href="/connect/profilo"
              className="flex min-w-0 items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <Avatar className="h-10 w-10 flex-shrink-0">
                <AvatarFallback>{getInitials(userName)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-base font-semibold leading-tight truncate">
                  <span className="sm:hidden">Ciao, {firstName}!</span>
                  <span className="hidden sm:inline">Ciao, {userName}!</span>
                </p>
                <p className="text-xs text-muted-foreground font-medium">Civico Zero Connect</p>
              </div>
            </Link>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <BuildingSwitcher variant="header" />
              <Link
                href="/connect/notifiche"
                className="relative h-10 w-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
                aria-label="Notifiche"
              >
                <Bell className="h-5 w-5 text-muted-foreground" />
                <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 bg-destructive rounded-full ring-2 ring-background" />
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-2xl md:max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-6 pb-24 md:pb-8 overflow-x-hidden">
          {children}
        </main>
      </div>

      <BottomNav portal="connect" />
      {showTour && (
        <OnboardingTour steps={CONNECT_TOUR_STEPS} onComplete={onTourComplete} storageKey="connect-tour-done" />
      )}
    </div>
  );
}
