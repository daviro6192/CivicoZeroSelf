'use client';

import { type ReactElement, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BackButton } from './back-button';

interface Breadcrumb {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: Breadcrumb[];
  actions?: ReactNode;
  className?: string;
  noBack?: boolean;
}

function isRootPath(pathname: string): boolean {
  return pathname.split('/').filter(Boolean).length <= 2;
}

function BackToParent({ breadcrumbs }: { breadcrumbs?: Breadcrumb[] }): ReactElement {
  if (breadcrumbs && breadcrumbs.length > 0) {
    const parent = breadcrumbs.length >= 2 ? breadcrumbs[breadcrumbs.length - 2] : breadcrumbs[0];
    if (parent?.href) {
      return <BackButton href={parent.href} label={parent.label} />;
    }
  }
  return <BackButton />;
}

function DesktopBreadcrumb({ breadcrumbs }: { breadcrumbs: Breadcrumb[] }): ReactElement {
  return (
    <nav className="flex items-center gap-1.5 text-sm text-muted-foreground min-w-0">
      {breadcrumbs.map((crumb, i) => {
        const isLast = i === breadcrumbs.length - 1;
        return (
          <span key={crumb.label} className={cn('flex items-center gap-1.5 min-w-0', isLast ? 'truncate' : 'shrink-0')}>
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
            {crumb.href ? (
              <Link href={crumb.href} className="hover:text-primary transition-colors whitespace-nowrap truncate">
                {crumb.label}
              </Link>
            ) : (
              <span className="text-foreground font-medium truncate">{crumb.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
  noBack,
}: PageHeaderProps): ReactElement {
  const pathname = usePathname();
  const hasBreadcrumbs = breadcrumbs !== undefined && breadcrumbs.length > 0;
  const showBack = !noBack && !isRootPath(pathname);
  const showDesktopBack = showBack && !hasBreadcrumbs;
  return (
    <div className={cn('mb-8', className)}>
      {showBack && (
        <div className="mb-3 sm:hidden">
          <BackToParent breadcrumbs={breadcrumbs} />
        </div>
      )}
      {hasBreadcrumbs && (
        <div className="mb-3 hidden sm:block">
          <DesktopBreadcrumb breadcrumbs={breadcrumbs} />
        </div>
      )}
      {showDesktopBack && (
        <div className="mb-3 hidden sm:block">
          <BackToParent breadcrumbs={breadcrumbs} />
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold tracking-tight break-words">{title}</h1>
          {description && <p className="text-base text-muted-foreground mt-1">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-3 flex-shrink-0 flex-wrap">{actions}</div>}
      </div>
    </div>
  );
}
