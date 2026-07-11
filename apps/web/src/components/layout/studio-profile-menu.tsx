'use client';

import { type ReactElement, type RefObject, useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { UserCircle, CreditCard, LogOut, HelpCircle, Settings, ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useHoverDropdown } from '@/hooks/use-hover-dropdown';
import { cn } from '@/lib/utils';

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function ProfileDropLink({
  href,
  icon: Icon,
  label,
  onClick,
}: {
  href: string;
  icon: typeof UserCircle;
  label: string;
  onClick: () => void;
}): ReactElement {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2 px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
    >
      <Icon className="h-3.5 w-3.5 text-gray-400" />
      {label}
    </Link>
  );
}

function LogoutButton(): ReactElement {
  const auth = useAuth();
  return (
    <button
      type="button"
      onClick={(): void => {
        void auth.logout();
      }}
      className="flex items-center gap-2 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"
    >
      <LogOut className="h-3.5 w-3.5" />
      Esci
    </button>
  );
}

function ProfileDropdown({
  userName,
  userEmail,
  open,
  close,
}: {
  userName: string;
  userEmail: string;
  open: boolean;
  close: () => void;
}): ReactElement {
  if (!open) {
    return <></>;
  }
  return (
    <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl border border-gray-200/80 shadow-lg z-50 animate-fade-in overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-gray-100">
        <p className="text-sm font-semibold text-gray-800 truncate">{userName}</p>
        <p className="text-[11px] text-gray-500 truncate">{userEmail}</p>
      </div>
      <div className="py-0.5">
        <ProfileDropLink href="/studio/profilo" icon={UserCircle} label="Profilo" onClick={close} />
        <ProfileDropLink href="/studio/abbonamento" icon={CreditCard} label="Abbonamento" onClick={close} />
        <ProfileDropLink href="/studio/impostazioni-studio" icon={Settings} label="Impostazioni" onClick={close} />
        <ProfileDropLink href="/studio/aiuto" icon={HelpCircle} label="Aiuto" onClick={close} />
      </div>
      <div className="border-t border-gray-100 py-0.5">
        <LogoutButton />
      </div>
    </div>
  );
}

function useClickOutside<T extends HTMLElement>(ref: RefObject<T | null>, open: boolean, close: () => void): void {
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const handler = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        close();
      }
    };
    document.addEventListener('mousedown', handler);
    return (): void => {
      document.removeEventListener('mousedown', handler);
    };
  }, [open, close, ref]);
}

function ProfileMenuMobile({ userName, userEmail }: { userName: string; userEmail: string }): ReactElement {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback((): void => {
    setOpen(false);
  }, []);
  useClickOutside(ref, open, close);
  return (
    <div className="md:hidden relative" ref={ref}>
      <button
        type="button"
        aria-label="Profilo"
        onClick={(): void => {
          setOpen((v) => !v);
        }}
        className="h-8 w-8 rounded-full bg-primary-400 flex items-center justify-center"
      >
        <span className="text-white text-xs font-semibold">{getInitials(userName)}</span>
      </button>
      <ProfileDropdown userName={userName} userEmail={userEmail} open={open} close={close} />
    </div>
  );
}

function ProfileMenuDesktop({ userName, userEmail }: { userName: string; userEmail: string }): ReactElement {
  const { open, onEnter, onLeave, close } = useHoverDropdown();
  return (
    <div
      className="relative hidden md:block"
      data-tour="nav-impostazioni"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <button
        type="button"
        className="flex items-center gap-2 px-1.5 py-1 rounded-xl hover:bg-gray-50 transition-colors"
      >
        <div className="h-8 w-8 rounded-full bg-primary-400 flex items-center justify-center">
          <span className="text-white text-xs font-semibold">{getInitials(userName)}</span>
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
      <ProfileDropdown userName={userName} userEmail={userEmail} open={open} close={close} />
    </div>
  );
}

export function ProfileMenu({ userName, userEmail }: { userName: string; userEmail: string }): ReactElement {
  return (
    <>
      <ProfileMenuMobile userName={userName} userEmail={userEmail} />
      <ProfileMenuDesktop userName={userName} userEmail={userEmail} />
    </>
  );
}
