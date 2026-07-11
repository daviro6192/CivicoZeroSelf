'use client';

import { type ReactElement, type ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { StudioLayout } from '@/components/layout/studio-layout';
import { PlanErrorListener } from '@/components/shared/plan-error-listener';
import { F24AlertBanner } from '@/components/shared/f24-alert-banner';
import { useAuth, getDashboardPath } from '@/context/auth-context';

interface StudioRouteLayoutProps {
  children: ReactNode;
}

const ALLOWED_ROLES = new Set(['admin', 'staff']);

export default function StudioRouteLayout({ children }: StudioRouteLayoutProps): ReactElement {
  const auth = useAuth();
  const router = useRouter();
  const role = auth.user?.role;
  const isAllowed = role ? ALLOWED_ROLES.has(role) : true;

  useEffect(() => {
    if (auth.isLoading || !role) {
      return;
    }
    if (!ALLOWED_ROLES.has(role)) {
      router.replace(getDashboardPath(role));
    }
  }, [auth.isLoading, role, router]);

  if (!isAllowed) {
    return <></>;
  }

  return (
    <StudioLayout>
      <PlanErrorListener />
      <F24AlertBanner />
      {children}
    </StudioLayout>
  );
}
