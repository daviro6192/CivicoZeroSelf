'use client';

import { type ReactElement, type ReactNode, useState, useRef } from 'react';
import Link from 'next/link';
import { Menu, UserCircle, LogOut, ChevronDown } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { StaffSidebar } from '@/components/layout/staff-sidebar';
import { useAuth } from '@/context/auth-context';
import { cn } from '@/lib/utils';

interface StaffLayoutProps {
  children: ReactNode;
}

const AVATAR_COLORS = ['bg-primary-400', 'bg-accent-400', 'bg-success-500', 'bg-info-500', 'bg-warning-500'];

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length] ?? 'bg-primary-100 text-primary-700';
}

function ProfileDropdown({
  userName,
  userEmail,
  open,
  onEnter,
  onLeave,
}: {
  userName: string;
  userEmail: string;
  open: boolean;
  onEnter: () => void;
  onLeave: () => void;
}): ReactElement {
  return (
    <div className="relative" onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <button
        type="button"
        className="flex items-center gap-2 px-1.5 py-1 rounded-xl hover:bg-gray-50 transition-colors"
      >
        <div
          className={cn(
            'h-8 w-8 rounded-full flex items-center justify-center font-semibold text-white text-xs',
            getAvatarColor(userName),
          )}
        >
          {getInitials(userName)}
        </div>
        <div className="hidden lg:block text-left max-w-[140px]">
          <p className="text-[13px] font-medium text-gray-800 leading-tight truncate">{userName}</p>
        </div>
        <ChevronDown
          className={cn(
            'h-3 w-3 text-gray-400 hidden lg:block transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl border border-gray-200/80 shadow-lg z-50 animate-fade-in overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-gray-100">
            <p className="text-sm font-semibold text-gray-800 truncate">{userName}</p>
            <p className="text-[11px] text-gray-500 truncate">{userEmail}</p>
          </div>
          <div className="py-0.5">
            <Link
              href="/staff/dashboard"
              className="flex items-center gap-2 px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <UserCircle className="h-3.5 w-3.5 text-gray-400" />
              Profilo
            </Link>
          </div>
          <div className="border-t border-gray-100 py-0.5">
            <StaffLogoutButton />
          </div>
        </div>
      )}
    </div>
  );
}

function StaffTopBar({
  collapsed,
  userName,
  userEmail,
  profileOpen,
  onProfileEnter,
  onProfileLeave,
}: {
  collapsed: boolean;
  userName: string;
  userEmail: string;
  profileOpen: boolean;
  onProfileEnter: () => void;
  onProfileLeave: () => void;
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
      <div className="flex items-center gap-3 px-4 md:px-6">
        <Sheet>
          <SheetTrigger asChild>
            <button
              type="button"
              className="md:hidden h-9 w-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-600"
            >
              <Menu className="h-5 w-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-[220px]">
            <StaffSidebar collapsed={false} onToggle={() => {}} />
          </SheetContent>
        </Sheet>
        <Link href="/staff/dashboard" className="md:hidden flex items-center gap-2">
          <img src="/logo-icon.svg" alt="CivicoZero" className="h-7 w-7" />
        </Link>
      </div>
      <div className="flex items-center gap-1.5 px-4 md:px-6">
        <ProfileDropdown
          userName={userName}
          userEmail={userEmail}
          open={profileOpen}
          onEnter={onProfileEnter}
          onLeave={onProfileLeave}
        />
      </div>
    </header>
  );
}

export function StaffLayout({ children }: StaffLayoutProps): ReactElement {
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileTimeout = useRef<NodeJS.Timeout | null>(null);

  const userName = 'Laura Verdi';
  const userEmail = 'laura@studiobianchi.it';

  function handleProfileEnter(): void {
    if (profileTimeout.current) {
      clearTimeout(profileTimeout.current);
    }
    setProfileOpen(true);
  }

  function handleProfileLeave(): void {
    profileTimeout.current = setTimeout(() => {
      setProfileOpen(false);
    }, 200);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* sidebar - desktop */}
      <div className="hidden md:block">
        <StaffSidebar
          collapsed={collapsed}
          onToggle={() => {
            setCollapsed(!collapsed);
          }}
        />
      </div>

      <StaffTopBar
        collapsed={collapsed}
        userName={userName}
        userEmail={userEmail}
        profileOpen={profileOpen}
        onProfileEnter={handleProfileEnter}
        onProfileLeave={handleProfileLeave}
      />

      {/* content */}
      <div className={cn('pt-14 transition-all duration-300', collapsed ? 'md:ml-[60px]' : 'md:ml-[220px]')}>
        <main className="p-4 md:p-8 pb-20 md:pb-8 animate-page-enter">{children}</main>
      </div>
    </div>
  );
}

function StaffLogoutButton(): ReactElement {
  const auth = useAuth();
  return (
    <button
      type="button"
      onClick={() => {
        void auth.logout();
      }}
      className="flex items-center gap-2 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"
    >
      <LogOut className="h-3.5 w-3.5" />
      Esci
    </button>
  );
}
