import { type ReactElement, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AuthHeroPanel } from './auth-hero-panel';

interface AuthSplitShellProps {
  children: ReactNode;
  hero?: ReactNode;
}

export function AuthSplitShell({ children, hero }: AuthSplitShellProps): ReactElement {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2 bg-white">
      <FormPanel>{children}</FormPanel>
      <div className="hidden lg:block">{hero ?? <AuthHeroPanel />}</div>
    </div>
  );
}

function FormPanel({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="min-h-screen flex flex-col px-6 sm:px-8 lg:px-12 py-8 lg:py-16 max-w-xl mx-auto w-full">
      <FormPanelTopBar />
      <div className="flex-1 flex flex-col justify-center">{children}</div>
    </div>
  );
}

function FormPanelTopBar(): ReactElement {
  return (
    <div className="flex items-center justify-between mb-8">
      <Link href="/" className="lg:hidden flex items-center gap-2">
        <img src="/logo-icon.svg" alt="CivicoZero" className="h-8 w-8" />
        <span className="font-semibold tracking-tight">CivicoZero</span>
      </Link>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors lg:flex hidden"
      >
        <ArrowLeft className="h-4 w-4" />
        Torna al sito
      </Link>
      <Link
        href="/"
        aria-label="Torna al sito"
        className="lg:hidden text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>
    </div>
  );
}
