'use client';

import { type ReactElement, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface NavLink {
  href: string;
  label: string;
}

const LINKS: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/faq', label: 'FAQ' },
  { href: '/webinar', label: 'Webinar' },
  { href: '/contattaci', label: 'Contattaci' },
];

function getLinkClass(active: boolean, scrolled: boolean): string {
  if (active) {
    return scrolled ? 'text-primary bg-primary/10' : 'text-white bg-white/15';
  }
  return scrolled
    ? 'text-muted-foreground hover:text-foreground hover:bg-muted'
    : 'text-white/75 hover:text-white hover:bg-white/10';
}

function DesktopLinks({ pathname, scrolled }: { pathname: string; scrolled: boolean }): ReactElement {
  return (
    <div className="hidden md:flex items-center gap-0.5">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={cn(
            'px-4 py-2 text-sm font-medium rounded-full transition-all duration-200',
            getLinkClass(pathname === link.href, scrolled),
          )}
        >
          {link.label}
        </Link>
      ))}
    </div>
  );
}

function DesktopCta({ scrolled }: { scrolled: boolean }): ReactElement {
  return (
    <div className="hidden md:flex items-center gap-3">
      <Button
        variant={scrolled ? 'outline' : 'ghost'}
        size="sm"
        asChild
        className={cn(!scrolled && 'text-white/85 border-white/25 hover:bg-white/10 hover:text-white')}
      >
        <Link href="/login">Accedi</Link>
      </Button>
      <Button variant="accent" size="sm" asChild className="gap-1.5 shadow-md shadow-accent-400/20">
        <Link href="/registrazione">
          Inizia Gratis
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </Button>
    </div>
  );
}

function MobileMenu({ pathname, onClose }: { pathname: string; onClose: () => void }): ReactElement {
  return (
    <div className="md:hidden bg-background border-t shadow-xl">
      <div className="px-4 py-5 space-y-1">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={onClose}
            className={cn(
              'block px-4 py-3 text-base font-medium rounded-xl transition-colors',
              pathname === link.href ? 'text-primary bg-primary/10' : 'text-foreground hover:bg-muted',
            )}
          >
            {link.label}
          </Link>
        ))}
        <div className="pt-4 flex flex-col gap-2.5">
          <Button variant="outline" size="lg" asChild className="w-full">
            <Link href="/login" onClick={onClose}>
              Accedi
            </Link>
          </Button>
          <Button variant="accent" size="lg" asChild className="w-full">
            <Link href="/registrazione" onClick={onClose}>
              Inizia Gratis
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function MobileToggle({
  solid,
  open,
  onToggle,
}: {
  solid: boolean;
  open: boolean;
  onToggle: () => void;
}): ReactElement {
  return (
    <button
      type="button"
      className={cn(
        'md:hidden h-10 w-10 flex items-center justify-center rounded-xl transition-colors',
        solid ? 'hover:bg-muted text-foreground' : 'hover:bg-white/10 text-white',
      )}
      onClick={onToggle}
      aria-label="Menu"
    >
      {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
    </button>
  );
}

function NavBrand({ solid }: { solid: boolean }): ReactElement {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <img
        src="/logo.svg"
        alt="CivicoZero"
        className={cn(
          'h-9 w-auto transition-all duration-200 group-hover:scale-105',
          solid ? '' : 'brightness-0 invert',
        )}
      />
    </Link>
  );
}

export function LandingNavbar(): ReactElement {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === '/';

  useEffect(() => {
    function onScroll(): void {
      setScrolled(window.scrollY > 20);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return (): void => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const solid = scrolled || !isHome;

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        solid ? 'bg-background/90 backdrop-blur-xl border-b shadow-sm' : 'bg-transparent border-b border-transparent',
      )}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] h-16 md:h-20">
          <div className="md:justify-self-start">
            <NavBrand solid={solid} />
          </div>

          <DesktopLinks pathname={pathname} scrolled={solid} />

          <div className="md:justify-self-end">
            <DesktopCta scrolled={solid} />
          </div>

          <MobileToggle
            solid={solid}
            open={mobileOpen}
            onToggle={(): void => {
              setMobileOpen(!mobileOpen);
            }}
          />
        </div>
      </div>

      {mobileOpen && (
        <MobileMenu
          pathname={pathname}
          onClose={() => {
            setMobileOpen(false);
          }}
        />
      )}
    </nav>
  );
}
