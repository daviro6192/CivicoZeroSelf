'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  MessageSquare,
  Wrench,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  icon: LucideIcon;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/staff/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/staff/immobili', icon: Building2, label: 'Immobili' },
  { href: '/staff/ticket', icon: MessageSquare, label: 'Ticket' },
  { href: '/staff/manutenzioni', icon: Wrench, label: 'Interventi' },
];

interface StaffSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

function isActive(pathname: string, href: string): boolean {
  if (href === '/staff/dashboard') {
    return pathname === '/staff/dashboard' || pathname === '/staff';
  }
  return pathname.startsWith(href);
}

function NavLink({ item, collapsed, pathname }: { item: NavItem; collapsed: boolean; pathname: string }): ReactElement {
  const active = isActive(pathname, item.href);

  const link = (
    <Link
      href={item.href}
      className={cn(
        'flex items-center rounded-xl transition-all duration-150 relative',
        collapsed ? 'justify-center w-full h-9' : 'gap-3 px-3 h-10',
        active
          ? 'bg-white/15 text-white shadow-sm shadow-black/10'
          : 'text-primary-200 hover:bg-white/8 hover:text-white',
      )}
    >
      <item.icon className={cn('h-[18px] w-[18px] flex-shrink-0', active && 'text-accent-300')} />
      {!collapsed && (
        <span className={cn('text-[13px] truncate', active ? 'font-semibold' : 'font-medium')}>{item.label}</span>
      )}
      {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-accent-400 rounded-r-full" />}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return link;
}

function StaffLogo({ collapsed }: { collapsed: boolean }): ReactElement {
  return (
    <div className={cn('flex items-center h-16 border-b border-white/8', collapsed ? 'px-2 justify-center' : 'px-4')}>
      <Link href="/" className="flex items-center gap-2.5">
        <img
          src="/logo-icon.svg"
          alt="CivicoZero"
          className={cn('brightness-0 invert flex-shrink-0', collapsed ? 'h-8 w-8' : 'h-9 w-9')}
        />
        {!collapsed && (
          <span className="text-[9px] font-semibold text-primary-200/80 uppercase tracking-widest">Staff</span>
        )}
      </Link>
    </div>
  );
}

function CollapseToggle({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }): ReactElement {
  return (
    <div className={cn('border-t border-white/8 py-3', collapsed ? 'px-1.5' : 'px-2.5')}>
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          'flex items-center gap-3 h-9 rounded-xl text-primary-300/70 hover:bg-white/5 hover:text-primary-200 transition-all w-full',
          collapsed ? 'justify-center px-0' : 'px-3',
        )}
        aria-label={collapsed ? 'Espandi' : 'Comprimi'}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <>
            <ChevronLeft className="h-4 w-4 flex-shrink-0" />
            <span className="text-xs font-medium">Comprimi</span>
          </>
        )}
      </button>
    </div>
  );
}

export function StaffSidebar({ collapsed, onToggle }: StaffSidebarProps): ReactElement {
  const pathname = usePathname();
  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          'fixed top-0 left-0 h-screen flex flex-col transition-all duration-300 ease-out z-40 overflow-hidden',
          'bg-gradient-to-b from-primary-500 to-primary-600',
          collapsed ? 'w-[60px]' : 'w-[220px]',
        )}
      >
        <StaffLogo collapsed={collapsed} />
        <nav className={cn('flex-1 py-3 overflow-y-auto', collapsed ? 'px-1' : 'px-2.5')}>
          <div className={collapsed ? 'flex flex-col gap-1.5' : 'flex flex-col gap-1'}>
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.href} item={item} collapsed={collapsed} pathname={pathname} />
            ))}
          </div>
        </nav>
        <CollapseToggle collapsed={collapsed} onToggle={onToggle} />
      </aside>
    </TooltipProvider>
  );
}
