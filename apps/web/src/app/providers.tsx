'use client';

import { type ReactElement, type ReactNode } from 'react';
import { AuthProvider } from '@/context/auth-context';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps): ReactElement {
  return <AuthProvider>{children}</AuthProvider>;
}
