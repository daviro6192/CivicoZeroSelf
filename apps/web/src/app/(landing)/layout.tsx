import { type ReactElement, type ReactNode } from 'react';
import { LandingNavbar } from '@/components/layout/landing-navbar';
import { LandingFooter } from '@/components/layout/landing-footer';

interface LandingRouteLayoutProps {
  children: ReactNode;
}

export default function LandingRouteLayout({ children }: LandingRouteLayoutProps): ReactElement {
  return (
    <>
      <LandingNavbar />
      <main className="min-h-screen overflow-x-hidden">{children}</main>
      <LandingFooter />
    </>
  );
}
