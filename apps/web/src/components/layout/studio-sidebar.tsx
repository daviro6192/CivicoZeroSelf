'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Wallet,
  Truck,
  Wrench,
  Users,
  FolderOpen,
  MessageSquare,
  ListTodo,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  UserCircle,
  Send,
  Lock,
  type LucideIcon,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useStudioPlan, type PlanModule } from '@/hooks/use-studio-plan';
import { useAuth } from '@/context/auth-context';

interface NavItem {
  href: string;
  icon: LucideIcon;
  label: string;
  module?: PlanModule;
  badge?: number | null;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Panoramica',
    items: [{ href: '/studio/dashboard', icon: LayoutDashboard, label: 'Dashboard' }],
  },
  {
    label: 'Anagrafica condominio',
    items: [
      { href: '/studio/immobili', icon: Building2, label: 'Immobili' },
      { href: '/studio/condomini', icon: UserCircle, label: 'Condomini' },
    ],
  },
  {
    label: '',
    items: [
      { href: '/studio/documenti', icon: FolderOpen, label: 'Documenti' },
      { href: '/studio/assemblee', icon: Users, label: 'Assemblee', module: 'moduleAssemblies' },
    ],
  },
  {
    label: 'Economia',
    items: [
      { href: '/studio/finanze', icon: Wallet, label: 'Finanze', module: 'moduleFinance' },
      { href: '/studio/morosita', icon: AlertTriangle, label: 'Morosità', module: 'moduleDelinquency' },
    ],
  },
  {
    label: 'Operativo',
    items: [
      { href: '/studio/agenda', icon: ListTodo, label: 'Agenda' },
      { href: '/studio/interventi', icon: Wrench, label: 'Interventi' },
      { href: '/studio/fornitori', icon: Truck, label: 'Fornitori' },
      { href: '/studio/ticket', icon: MessageSquare, label: 'Ticket', module: 'moduleTicketing' },
      { href: '/studio/comunicazioni', icon: Send, label: 'Comunicazioni', module: 'moduleCommunications' },
    ],
  },
];

interface StudioSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}

function isActive(pathname: string, href: string): boolean {
  if (href === '/studio/dashboard') {
    return pathname === '/studio/dashboard' || pathname === '/studio';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getLinkStyle(locked: boolean, active: boolean): string {
  if (locked) {
    return 'text-primary-300/40 hover:bg-white/5';
  }
  if (active) {
    return 'bg-white/15 text-white shadow-sm shadow-black/10';
  }
  return 'text-primary-200 hover:bg-white/8 hover:text-white';
}

function NavLinkContent({ item, locked, active }: { item: NavItem; locked: boolean; active: boolean }): ReactElement {
  return (
    <>
      <span className={cn('text-[13px] truncate', active && !locked ? 'font-semibold' : 'font-medium')}>
        {item.label}
      </span>
      {locked && <Lock className="ml-auto h-3 w-3 text-primary-300/40 flex-shrink-0" />}
      {!locked && item.badge !== null && item.badge !== undefined && (
        <span className="ml-auto flex-shrink-0 h-5 min-w-[20px] px-1.5 rounded-full text-[10px] font-bold text-white bg-accent-400 flex items-center justify-center">
          {item.badge}
        </span>
      )}
    </>
  );
}

function NavLinkInner({
  item,
  collapsed,
  locked,
  active,
  onClick,
}: {
  item: NavItem;
  collapsed: boolean;
  locked: boolean;
  active: boolean;
  onClick?: () => void;
}): ReactElement {
  return (
    <Link
      href={locked ? '/studio/upgrade' : item.href}
      onClick={onClick}
      data-tour={item.href.replace('/studio/', 'nav-')}
      className={cn(
        'flex items-center rounded-xl transition-all duration-150 relative',
        collapsed ? 'justify-center w-full h-9' : 'gap-3 px-3 h-10',
        getLinkStyle(locked, active),
      )}
    >
      <item.icon className={cn('h-[18px] w-[18px] flex-shrink-0', active && !locked && 'text-accent-300')} />
      {!collapsed && <NavLinkContent item={item} locked={locked} active={active} />}
      {active && !locked && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-accent-400 rounded-r-full" />
      )}
    </Link>
  );
}

function NavLink({
  item,
  collapsed,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  pathname: string;
  onNavigate?: () => void;
}): ReactElement {
  const { hasModule } = useStudioPlan();
  const active = isActive(pathname, item.href);
  const locked = item.module !== undefined && !hasModule(item.module);
  const inner = <NavLinkInner item={item} collapsed={collapsed} locked={locked} active={active} onClick={onNavigate} />;

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{inner}</TooltipTrigger>
        <TooltipContent side="right">{locked ? `${item.label} (Pro)` : item.label}</TooltipContent>
      </Tooltip>
    );
  }
  return inner;
}

function SidebarLogo({ collapsed }: { collapsed: boolean }): ReactElement {
  return (
    <div className={cn('flex items-center h-16 border-b border-white/8', collapsed ? 'px-2 justify-center' : 'px-4')}>
      <Link href="/" className="flex items-center gap-2.5 min-w-0">
        <img
          src="/logo-icon.svg"
          alt="CivicoZero"
          className={cn('brightness-0 invert flex-shrink-0', collapsed ? 'h-8 w-8' : 'h-9 w-9')}
        />
        {!collapsed && (
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-sm font-bold text-white tracking-tight truncate">CivicoZero</span>
            <span className="text-[9px] font-semibold text-primary-200/70 uppercase tracking-[0.2em]">Studio</span>
          </div>
        )}
      </Link>
    </div>
  );
}

function SidebarNav({
  collapsed,
  pathname,
  onNavigate,
}: {
  collapsed: boolean;
  pathname: string;
  onNavigate?: () => void;
}): ReactElement {
  return (
    <nav className={cn('flex-1 py-3 overflow-y-auto', collapsed ? 'px-1' : 'px-2.5')}>
      <div className={collapsed ? 'flex flex-col gap-1.5' : 'flex flex-col gap-4'}>
        {NAV_SECTIONS.map((section) => (
          <div key={section.label || section.items[0]?.href || 'section'}>
            {!collapsed && section.label.length > 0 && (
              <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-300/40 px-3 mb-1.5">
                {section.label}
              </p>
            )}
            {collapsed && <div className="h-px bg-white/10 mx-1 mb-1.5" />}
            <div className={collapsed ? 'flex flex-col gap-0.5' : 'flex flex-col gap-1'}>
              {section.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  collapsed={collapsed}
                  pathname={pathname}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}

function UpgradeBanner(): ReactElement {
  return (
    <div className="px-2.5 pb-2">
      <Link
        href="/studio/upgrade"
        className="block p-3 rounded-xl bg-accent-400/20 border border-accent-400/30 hover:bg-accent-400/30 transition-colors"
      >
        <p className="text-[11px] font-semibold text-accent-300">Passa a Pro</p>
        <p className="text-[10px] text-primary-200/70 mt-0.5">Sblocca tutte le funzionalità</p>
      </Link>
    </div>
  );
}

function CollapseToggle({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }): ReactElement {
  return (
    <div className={cn('py-2', collapsed ? 'px-1.5' : 'px-2.5')}>
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center justify-center h-7 w-7 rounded-md text-primary-300/50 hover:bg-white/5 hover:text-primary-200 transition-colors ml-auto"
        aria-label={collapsed ? 'Espandi' : 'Comprimi'}
      >
        {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

function hasAllModules(config: { [k: string]: unknown }): boolean {
  return (
    Boolean(config.moduleFinance) &&
    Boolean(config.moduleDelinquency) &&
    Boolean(config.moduleAssemblies) &&
    Boolean(config.moduleAi) &&
    Boolean(config.moduleCommunications) &&
    Boolean(config.moduleTicketing) &&
    Boolean(config.moduleSmtpCustom)
  );
}

export function StudioSidebar({ collapsed, onToggle, onNavigate }: StudioSidebarProps): ReactElement {
  const pathname = usePathname();
  const { plan } = useStudioPlan();
  const { user } = useAuth();
  const showUpgradeBanner =
    plan !== null && user?.role === 'admin' && !hasAllModules(plan.config as unknown as Record<string, unknown>);
  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          'fixed top-0 left-0 h-screen flex flex-col transition-all duration-300 ease-out z-40 overflow-hidden',
          'bg-gradient-to-b from-primary-500 to-primary-600',
          collapsed ? 'w-[60px]' : 'w-[220px]',
        )}
      >
        <SidebarLogo collapsed={collapsed} />
        <SidebarNav collapsed={collapsed} pathname={pathname} onNavigate={onNavigate} />
        {showUpgradeBanner && !collapsed && <UpgradeBanner />}
        <CollapseToggle collapsed={collapsed} onToggle={onToggle} />
      </aside>
    </TooltipProvider>
  );
}
