'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Building2,
  Wallet,
  Users,
  AlertCircle,
  FileText,
  Wrench,
  Send,
  Briefcase,
  Bell,
  UserCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BuildingSwitcher } from '@/components/layout/building-switcher';

interface NavItem {
  href: string;
  icon: LucideIcon;
  label: string;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Casa',
    items: [{ href: '/connect/home', icon: Home, label: 'Home' }],
  },
  {
    label: '',
    items: [
      { href: '/connect/immobili', icon: Building2, label: 'Immobili' },
      { href: '/connect/documenti', icon: FileText, label: 'Documenti' },
    ],
  },
  {
    label: 'Servizi',
    items: [
      { href: '/connect/finanze', icon: Wallet, label: 'Finanze' },
      { href: '/connect/assemblee', icon: Users, label: 'Assemblee' },
      { href: '/connect/interventi', icon: Wrench, label: 'Interventi' },
      { href: '/connect/segnalazioni', icon: AlertCircle, label: 'Segnalazioni' },
      { href: '/connect/comunicazioni', icon: Send, label: 'Comunicazioni' },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/connect/studio', icon: Briefcase, label: 'Amministratore' },
      { href: '/connect/notifiche', icon: Bell, label: 'Notifiche' },
      { href: '/connect/profilo', icon: UserCircle, label: 'Profilo' },
    ],
  },
];

export function ConnectSidebar(): ReactElement {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex fixed top-0 left-0 h-screen w-[220px] bg-background border-r flex-col z-40">
      <div className="flex items-center h-16 px-4 border-b">
        <Link href="/" className="flex items-center gap-2.5">
          <img src="/logo-icon.svg" alt="CivicoZero" className="h-9 w-9" />
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold">CivicoZero</span>
            <span className="text-[10px] font-medium text-primary uppercase tracking-wider">Connect</span>
          </div>
        </Link>
      </div>

      <BuildingSwitcher variant="sidebar" />

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-4">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label || section.items[0]?.href || 'section'}>
            {section.label.length > 0 && (
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-3 mb-1.5">
                {section.label}
              </p>
            )}
            <div className="space-y-1">
              {section.items.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-tour={`bnav-${item.label.toLowerCase()}`}
                    className={cn(
                      'flex items-center gap-3 px-3 h-10 rounded-xl transition-colors duration-150',
                      active
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <item.icon className="h-5 w-5 flex-shrink-0" />
                    <span className="text-sm">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
