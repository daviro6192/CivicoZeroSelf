'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  ListTodo,
  MessageSquare,
  Menu,
  Home,
  Wallet,
  AlertCircle,
  FileText,
  Users,
  CreditCard,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  icon: LucideIcon;
  label: string;
}

const STUDIO_ITEMS: NavItem[] = [
  { href: '/studio/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/studio/immobili', icon: Building2, label: 'Immobili' },
  { href: '/studio/agenda', icon: ListTodo, label: 'Agenda' },
  { href: '/studio/ticket', icon: MessageSquare, label: 'Ticket' },
];

const CONNECT_ITEMS: NavItem[] = [
  { href: '/connect/home', icon: Home, label: 'Home' },
  { href: '/connect/finanze', icon: Wallet, label: 'Finanze' },
  { href: '/connect/segnalazioni', icon: AlertCircle, label: 'Segnalazioni' },
  { href: '/connect/documenti', icon: FileText, label: 'Documenti' },
  { href: '/connect/more', icon: Menu, label: 'Altro' },
];

const ADMIN_ITEMS: NavItem[] = [
  { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/amministratori', icon: Users, label: 'Utenti' },
  { href: '/admin/piani', icon: CreditCard, label: 'Piani' },
  { href: '/admin/abbonamenti', icon: Wallet, label: 'Abbonamenti' },
];

interface BottomNavProps {
  portal?: 'studio' | 'connect' | 'admin';
}

const ITEMS_BY_PORTAL: Record<NonNullable<BottomNavProps['portal']>, NavItem[]> = {
  studio: STUDIO_ITEMS,
  connect: CONNECT_ITEMS,
  admin: ADMIN_ITEMS,
};

export function BottomNav({ portal = 'studio' }: BottomNavProps): ReactElement {
  const pathname = usePathname();
  const items = ITEMS_BY_PORTAL[portal];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
      <div className="bg-background/95 backdrop-blur-lg border-t rounded-t-2xl shadow-[0_-4px_24px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-around h-16 max-w-2xl mx-auto">
          {items.map((item) => {
            const active = pathname.startsWith(item.href.replace('/more', ''));
            return (
              <Link
                key={item.href}
                href={item.href}
                data-tour={`bnav-${item.label.toLowerCase()}`}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 flex-1 h-full transition-all duration-200',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <item.icon className={cn('h-5 w-5', active && 'scale-110')} />
                <span className={cn('text-[10px] font-medium', active && 'font-semibold')}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
