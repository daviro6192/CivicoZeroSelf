'use client';

import { type ReactElement, type ReactNode, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { NotificationBell } from '@/components/shared/notification-bell';
import { GlobalSearch } from '@/components/shared/global-search';
import { OnboardingTour, type TourStep } from '@/components/shared/onboarding-tour';
import { StudioSidebar } from '@/components/layout/studio-sidebar';
import { BottomNav } from '@/components/layout/bottom-nav';
import { ProfileMenu } from '@/components/layout/studio-profile-menu';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api-client';
import type { OnboardingStateDto } from '@civicozero/shared/dto/onboarding';
import { cn } from '@/lib/utils';

const ADMIN_TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="nav-dashboard"]',
    title: 'Dashboard',
    description: 'Benvenuto in CivicoZero! Questa e la tua dashboard.',
  },
  { target: '[data-tour="nav-immobili"]', title: 'Immobili', description: 'Qui gestisci i tuoi immobili e le unita.' },
  { target: '[data-tour="nav-condomini"]', title: 'Condomini', description: 'Aggiungi e gestisci i condomini.' },
  { target: '[data-tour="nav-finanze"]', title: 'Finanze', description: 'Monitora entrate, uscite e rate.' },
  {
    target: '[data-tour="nav-comunicazioni"]',
    title: 'Comunicazioni',
    description: 'Invia comunicazioni ai condomini.',
  },
  {
    target: '[data-tour="nav-impostazioni"]',
    title: 'Impostazioni',
    description: 'Configura il tuo studio nelle impostazioni.',
  },
];

function useOnboardingTour(): { showTour: boolean; onTourComplete: () => void } {
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    api<OnboardingStateDto>('/onboarding/state')
      .then((state) => {
        if (!state.tourCompleted) {
          setShowTour(true);
        }
      })
      .catch(() => {});
  }, []);

  const onTourComplete = useCallback((): void => {
    setShowTour(false);
    void api('/onboarding/tour-completed', { method: 'PATCH' }).catch(() => {});
  }, []);

  return { showTour, onTourComplete };
}

interface StudioLayoutProps {
  children: ReactNode;
}

function MobileHamburger(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="md:hidden h-9 w-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-600"
        >
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-[220px]">
        <StudioSidebar
          collapsed={false}
          onToggle={() => {}}
          onNavigate={() => {
            setOpen(false);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

function MobileLogo(): ReactElement {
  return (
    <Link href="/studio/dashboard" className="md:hidden flex items-center gap-2">
      <img src="/logo-icon.svg" alt="CivicoZero" className="h-7 w-7" />
    </Link>
  );
}

function MobileSearch(): ReactElement {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Cerca"
          className="md:hidden h-9 w-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-600"
        >
          <Search className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="top" className="p-4 pt-12">
        <SheetTitle className="sr-only">Ricerca globale</SheetTitle>
        <GlobalSearch autoFocus />
      </SheetContent>
    </Sheet>
  );
}

function TopBar({
  collapsed,
  userName,
  userEmail,
}: {
  collapsed: boolean;
  userName: string;
  userEmail: string;
}): ReactElement {
  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-30 h-14 flex items-center justify-between transition-all duration-300',
        'bg-white border-b border-gray-200/80',
        collapsed ? 'md:left-[60px]' : 'md:left-[220px]',
        'left-0',
      )}
    >
      <div className="flex items-center gap-3 px-4 md:px-6 flex-shrink-0">
        <MobileHamburger />
        <MobileLogo />
      </div>
      <div className="hidden md:flex flex-1 max-w-xl px-4">
        <GlobalSearch />
      </div>
      <div className="flex items-center gap-1.5 px-4 md:px-6 flex-shrink-0">
        <MobileSearch />
        <NotificationBell notificationsPath="/studio/notifiche" />
        <div className="w-px h-5 bg-gray-200 mx-1.5" />
        <ProfileMenu userName={userName} userEmail={userEmail} />
      </div>
    </header>
  );
}

export function StudioLayout({ children }: StudioLayoutProps): ReactElement {
  const [collapsed, setCollapsed] = useState(false);
  const { showTour, onTourComplete } = useOnboardingTour();
  const auth = useAuth();
  const userName = auth.user ? `${auth.user.firstName} ${auth.user.lastName}` : '';
  const userEmail = auth.user?.email ?? '';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="hidden md:block">
        <StudioSidebar
          collapsed={collapsed}
          onToggle={() => {
            setCollapsed(!collapsed);
          }}
        />
      </div>
      <TopBar collapsed={collapsed} userName={userName} userEmail={userEmail} />
      <div className={cn('pt-14 transition-all duration-300', collapsed ? 'md:ml-[60px]' : 'md:ml-[220px]')}>
        <main className="p-4 md:p-8 pb-24 md:pb-8 animate-page-enter overflow-x-hidden">{children}</main>
      </div>
      <BottomNav portal="studio" />
      {showTour && (
        <OnboardingTour steps={ADMIN_TOUR_STEPS} onComplete={onTourComplete} storageKey="studio-tour-done" />
      )}
    </div>
  );
}
