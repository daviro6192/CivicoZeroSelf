'use client';

import { type ReactElement, type ReactNode } from 'react';
import { ConnectLayout } from '@/components/layout/connect-layout';
import { CurrentBuildingProvider } from '@/context/current-building-context';
import { useAuth } from '@/context/auth-context';

interface ConnectRouteLayoutProps {
  children: ReactNode;
}

export default function ConnectRouteLayout({ children }: ConnectRouteLayoutProps): ReactElement {
  const { user } = useAuth();
  const userName = user ? `${user.firstName} ${user.lastName}`.trim() : undefined;
  return (
    <CurrentBuildingProvider>
      <ConnectLayout userName={userName || undefined}>{children}</ConnectLayout>
    </CurrentBuildingProvider>
  );
}
