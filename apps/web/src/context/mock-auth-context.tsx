'use client';

import { createContext, useContext, useState, type ReactNode, type ReactElement } from 'react';

interface MockAuthState {
  role: string;
  plan: string;
  isPro: boolean;
  setRole: (role: string) => void;
  setPlan: (plan: string) => void;
}

const MockAuthContext = createContext<MockAuthState>({
  role: 'admin',
  plan: 'pro',
  isPro: true,
  setRole: () => {},
  setPlan: () => {},
});

export function MockAuthProvider({ children }: { children: ReactNode }): ReactElement {
  const [role, setRole] = useState('admin');
  const [plan, setPlan] = useState('pro');

  const isPro = plan === 'pro' || role === 'superuser';

  return (
    <MockAuthContext.Provider value={{ role, plan, isPro, setRole, setPlan }}>{children}</MockAuthContext.Provider>
  );
}

export function useMockAuth(): MockAuthState {
  return useContext(MockAuthContext);
}
