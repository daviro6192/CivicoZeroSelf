import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Activity,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Mail,
  Wallet,
  UserCircle,
  Menu,
  type LucideIcon,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface AdminNavItem {
  href: string;
  icon: LucideIcon;
  label: string;
}

const NAV_ITEMS: AdminNavItem[] = [
  { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/amministratori', icon: Users, label: 'Gestione Utenti' },
  { href: '/admin/piani', icon: CreditCard, label: 'Piani' },
  { href: '/admin/sistema', icon: Activity, label: 'Sistema' },
  { href: '/admin/ai-settings', icon: Sparkles, label: 'Modelli AI' },
  { href: '/admin/code', icon: Mail, label: 'Code' },
  { href: '/admin/abbonamenti', icon: Wallet, label: 'Abbonamenti' },
  { href: '/admin/profilo', icon: UserCircle, label: 'Il mio profilo' },
];

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
  variant?: 'fixed' | 'inline';
}

export function AdminSidebar({ collapsed, onToggle, onNavigate, variant = 'fixed' }: AdminSidebarProps): ReactElement {
  const pathname = usePathname();
  const isInline = variant === 'inline';
  const effectiveCollapsed = isInline ? false : collapsed;

  return (
    <aside
      className={cn(
        'bg-gray-800 border-r border-gray-700 flex flex-col transition-all duration-300',
        isInline ? 'h-full w-full' : 'fixed top-0 left-0 h-screen z-40',
        !isInline && (effectiveCollapsed ? 'w-16' : 'w-56'),
      )}
    >
      <div className="flex items-center h-14 px-3 border-b border-gray-700">
        {!effectiveCollapsed ? (
          <div className="flex items-center gap-2">
            <img src="/logo-icon.svg" alt="CivicoZero" className="h-8 w-8 brightness-0 invert" />
            <span className="text-sm font-bold text-gray-100">Superuser</span>
          </div>
        ) : (
          <img src="/logo-icon.svg" alt="CivicoZero" className="h-8 w-8 brightness-0 invert mx-auto" />
        )}
      </div>

      <nav className="flex-1 py-4 px-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 px-3 h-10 rounded-xl transition-colors',
                active ? 'bg-gray-700 text-white' : 'text-gray-400 hover:bg-gray-700/50 hover:text-gray-200',
              )}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {!effectiveCollapsed && <span className="text-sm font-medium">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {!isInline && (
        <div className="border-t border-gray-700 py-3 px-2">
          <button
            type="button"
            onClick={onToggle}
            className="flex items-center gap-3 px-3 h-10 rounded-xl text-gray-400 hover:bg-gray-700/50 hover:text-gray-200 transition-colors w-full"
          >
            {effectiveCollapsed ? (
              <ChevronRight className="h-5 w-5 mx-auto" />
            ) : (
              <>
                <ChevronLeft className="h-5 w-5" />
                <span className="text-sm font-medium">Comprimi</span>
              </>
            )}
          </button>
        </div>
      )}
    </aside>
  );
}

function AdminMobileHamburger(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Apri menu"
          className="md:hidden h-9 w-9 flex items-center justify-center rounded-xl hover:bg-gray-700 text-gray-300"
        >
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-[220px] bg-gray-800 border-gray-700 text-gray-100">
        <AdminSidebar
          collapsed={false}
          onToggle={() => {}}
          variant="inline"
          onNavigate={() => {
            setOpen(false);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

interface AdminHeaderProps {
  collapsed: boolean;
}

export function AdminHeader({ collapsed: _collapsed }: AdminHeaderProps): ReactElement {
  return (
    <header className="sticky top-0 z-30 bg-gray-800/80 backdrop-blur-md border-b border-gray-700">
      <div className="flex items-center justify-between h-14 px-4 md:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <AdminMobileHamburger />
          <Link href="/admin/dashboard" className="md:hidden flex items-center gap-2">
            <img src="/logo-icon.svg" alt="CivicoZero" className="h-7 w-7 brightness-0 invert" />
          </Link>
          <span className="hidden md:inline text-sm text-gray-400">Pannello Amministrazione</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/profilo"
            aria-label="Il mio profilo"
            className="h-9 w-9 flex items-center justify-center rounded-full bg-gray-600 hover:bg-gray-500 transition-colors"
          >
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-transparent text-white text-xs">SU</AvatarFallback>
            </Avatar>
          </Link>
          <Link
            href="/login"
            aria-label="Esci"
            className="h-9 w-9 flex items-center justify-center rounded-xl hover:bg-gray-700 transition-colors"
          >
            <LogOut className="h-4 w-4 text-gray-400" />
          </Link>
        </div>
      </div>
    </header>
  );
}
