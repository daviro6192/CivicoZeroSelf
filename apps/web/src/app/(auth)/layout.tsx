import { type ReactElement, type ReactNode } from 'react';

interface AuthRouteLayoutProps {
  children: ReactNode;
}

export default function AuthRouteLayout({ children }: AuthRouteLayoutProps): ReactElement {
  return <>{children}</>;
}
