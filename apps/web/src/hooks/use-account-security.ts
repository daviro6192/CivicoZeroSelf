import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api, ApiClientError } from '@/lib/api-client';
import { usePasskeys } from '@/hooks/use-passkeys';
import type { PasskeyItem, SessionItem } from '@/app/studio/profilo/_components';

function apiError(err: unknown, fallback: string): string {
  return err instanceof ApiClientError ? err.message : fallback;
}

async function changePasswordApi(cur: string, next: string): Promise<void> {
  try {
    await api('/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword: cur, newPassword: next }),
    });
    toast.success('Password aggiornata');
  } catch (err) {
    toast.error(apiError(err, 'Errore nel cambio password'));
    throw err;
  }
}

async function setupTotpApi(currentPassword: string): Promise<{ qrCode: string }> {
  return api<{ qrCode: string }>('/auth/me/totp/setup', {
    method: 'POST',
    body: JSON.stringify({ currentPassword }),
  });
}

async function verifyTotpApi(code: string): Promise<void> {
  try {
    await api('/auth/me/totp/verify', { method: 'POST', body: JSON.stringify({ code }) });
    toast.success('2FA attivato');
  } catch (err) {
    toast.error(apiError(err, 'Codice non valido'));
    throw err;
  }
}

async function disableTotpApi(code: string, currentPassword: string): Promise<void> {
  try {
    await api('/auth/me/totp', { method: 'DELETE', body: JSON.stringify({ code, currentPassword }) });
    toast.success('2FA disattivato');
  } catch (err) {
    toast.error(apiError(err, 'Codice non valido'));
    throw err;
  }
}

async function toggleEmail2faApi(enabled: boolean, currentPassword: string): Promise<void> {
  try {
    await api('/auth/me/email-2fa', { method: 'PATCH', body: JSON.stringify({ enabled, currentPassword }) });
    toast.success(enabled ? '2FA email attivato' : '2FA email disattivato');
  } catch (err) {
    toast.error(apiError(err, 'Errore nel cambio impostazione 2FA email'));
    throw err;
  }
}

export interface AccountSecurityState {
  sessions: SessionItem[];
  loading: boolean;
  changePassword: (cur: string, next: string) => Promise<void>;
  revokeSession: (id: string) => Promise<void>;
  setupTotp: (currentPassword: string) => Promise<{ qrCode: string }>;
  verifyTotp: (code: string) => Promise<void>;
  disableTotp: (code: string, currentPassword: string) => Promise<void>;
  toggleEmail2fa: (enabled: boolean, currentPassword: string) => Promise<void>;
  passkeys: PasskeyItem[];
  passkeysLoading: boolean;
  registerPasskey: () => Promise<void>;
  deletePasskey: (id: string, currentPassword: string) => Promise<void>;
}

export function useAccountSecurity(): AccountSecurityState {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const pk = usePasskeys();

  const loadSessions = useCallback(async (): Promise<void> => {
    try {
      setSessions(await api<SessionItem[]>('/auth/me/sessions'));
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const revokeSession = async (id: string): Promise<void> => {
    try {
      await api(`/auth/me/sessions/${id}`, { method: 'DELETE' });
      toast.success('Sessione disconnessa');
      await loadSessions();
    } catch (err) {
      toast.error(apiError(err, 'Errore nella disconnessione'));
    }
  };

  return {
    sessions,
    loading,
    changePassword: changePasswordApi,
    revokeSession,
    setupTotp: setupTotpApi,
    verifyTotp: verifyTotpApi,
    disableTotp: disableTotpApi,
    toggleEmail2fa: toggleEmail2faApi,
    ...pk,
  };
}
