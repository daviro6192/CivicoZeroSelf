'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode, type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { startAuthentication } from '@simplewebauthn/browser';
import { api, setAccessToken, setCurrentBuildingId, CONNECT_BUILDING_STORAGE_KEY } from '@/lib/api-client';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: string;
  roles?: string[];
  studioId?: string;
  isActive: boolean;
  totpEnabled: boolean;
  email2faEnabled: boolean;
  onboardingCompleted: boolean;
}

export interface RoleChoice {
  role: string;
  studioId?: string;
  studioName?: string;
  label: string;
}

interface Session {
  id: string;
  ip: string;
  userAgent: string;
  createdAt: string;
  lastActive: string;
  current: boolean;
}

interface LoginResult {
  accessToken: string;
  requires2FA?: boolean;
  requiresSessionConfirm?: boolean;
  activeSessions?: Session[];
  requiresRoleChoice?: boolean;
  roleChoices?: RoleChoice[];
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  loginPasskey: (email?: string) => Promise<LoginResult>;
  loginConfirm: (email: string, password: string, forceDisconnect: boolean) => Promise<LoginResult>;
  register: (data: Record<string, unknown>) => Promise<LoginResult>;
  upgradeToAdmin: (data: Record<string, unknown>) => Promise<LoginResult>;
  switchRole: (role: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  verify2FA: (tempToken: string, code: string) => Promise<LoginResult>;
}

const ROLE_PATHS: Record<string, string> = {
  admin: '/studio/dashboard',
  staff: '/studio/dashboard',
  condomino: '/connect/home',
  supplier: '/fornitore/dashboard',
  superuser: '/admin/dashboard',
};

export function getDashboardPath(role: string): string {
  return ROLE_PATHS[role] ?? '/studio/dashboard';
}

const noop = (): Promise<never> => Promise.reject(new Error('AuthProvider not mounted'));

const AuthContext = createContext<AuthState>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  login: noop,
  loginPasskey: noop,
  loginConfirm: noop,
  register: noop,
  upgradeToAdmin: noop,
  switchRole: noop,
  logout: noop as () => Promise<void>,
  refreshProfile: noop as () => Promise<User | null>,
  verify2FA: noop,
});

function storeTokens(result: LoginResult): void {
  setAccessToken(result.accessToken);
}

interface PasskeyOptionsResponse {
  userId: string;
  challenge: string;
  rpId: string;
  allowCredentials: { id: string; transports?: string[] }[];
  timeout?: number;
  userVerification?: string;
}

function useLoginActions(): Pick<AuthState, 'login' | 'loginPasskey' | 'loginConfirm' | 'verify2FA'> {
  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    const result = await api<LoginResult>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (!result.requires2FA && !result.requiresSessionConfirm) {
      storeTokens(result);
    }
    return result;
  }, []);

  const loginPasskey = useCallback(async (email?: string): Promise<LoginResult> => {
    const options = await api<PasskeyOptionsResponse>('/auth/login/passkey/options', {
      method: 'POST',
      body: JSON.stringify(email ? { email } : {}),
    });
    const { userId, ...optionsJSON } = options;
    const credential = await startAuthentication({
      optionsJSON: optionsJSON as Parameters<typeof startAuthentication>[0]['optionsJSON'],
    });
    const result = await api<LoginResult>('/auth/login/passkey/verify', {
      method: 'POST',
      body: JSON.stringify(userId ? { response: credential, userId } : { response: credential }),
    });
    storeTokens(result);
    return result;
  }, []);

  const loginConfirm = useCallback(
    async (email: string, password: string, forceDisconnect: boolean): Promise<LoginResult> => {
      const body = JSON.stringify({ email, password, forceDisconnect });
      const result = await api<LoginResult>('/auth/login/confirm', { method: 'POST', body });
      storeTokens(result);
      return result;
    },
    [],
  );

  const verify2FA = useCallback(async (tempToken: string, code: string): Promise<LoginResult> => {
    const result = await api<LoginResult>('/auth/login/2fa', {
      method: 'POST',
      body: JSON.stringify({ tempToken, code }),
    });
    storeTokens(result);
    return result;
  }, []);

  return { login, loginPasskey, loginConfirm, verify2FA };
}

function useRoleActions(): Pick<AuthState, 'register' | 'upgradeToAdmin' | 'switchRole'> {
  const register = useCallback(async (data: Record<string, unknown>): Promise<LoginResult> => {
    const result = await api<LoginResult>('/auth/register', { method: 'POST', body: JSON.stringify(data) });
    storeTokens(result);
    return result;
  }, []);

  const upgradeToAdmin = useCallback(async (data: Record<string, unknown>): Promise<LoginResult> => {
    const result = await api<LoginResult>('/auth/upgrade-to-admin', { method: 'POST', body: JSON.stringify(data) });
    storeTokens(result);
    return result;
  }, []);

  const switchRole = useCallback(async (role: string): Promise<LoginResult> => {
    const result = await api<LoginResult>('/auth/switch-role', { method: 'POST', body: JSON.stringify({ role }) });
    storeTokens(result);
    return result;
  }, []);

  return { register, upgradeToAdmin, switchRole };
}

function useAuthActions(
  fetchProfile: () => Promise<User | null>,
): Pick<
  AuthState,
  | 'login'
  | 'loginPasskey'
  | 'loginConfirm'
  | 'register'
  | 'upgradeToAdmin'
  | 'switchRole'
  | 'verify2FA'
  | 'logout'
  | 'refreshProfile'
> {
  const router = useRouter();
  const loginActions = useLoginActions();
  const roleActions = useRoleActions();

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setAccessToken(null);
    setCurrentBuildingId(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(CONNECT_BUILDING_STORAGE_KEY);
    }
    document.cookie = 'hasSession=; path=/; max-age=0';
    router.push('/login');
  }, [router]);

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    return fetchProfile();
  }, [fetchProfile]);

  return { ...loginActions, ...roleActions, logout, refreshProfile };
}

export function AuthProvider({ children }: { children: ReactNode }): ReactElement {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = useCallback(async (): Promise<User | null> => {
    try {
      const u = await api<User>('/auth/me');
      setUser(u);
      return u;
    } catch {
      setUser(null);
      setAccessToken(null);
      return null;
    }
  }, []);

  const actions = useAuthActions(fetchProfile);

  useEffect(() => {
    const hasSession = typeof document !== 'undefined' && document.cookie.includes('hasSession=1');
    if (!hasSession) {
      setIsLoading(false);
      return;
    }
    fetchProfile()
      .catch(() => {
        setAccessToken(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [fetchProfile]);

  return (
    <AuthContext.Provider value={{ user, isLoading, isAuthenticated: !!user, ...actions }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

export type { User, Session, LoginResult };
