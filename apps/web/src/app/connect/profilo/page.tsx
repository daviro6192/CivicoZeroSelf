'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { useAuth } from '@/context/auth-context';
import { startRegistration } from '@simplewebauthn/browser';
import { api, ApiClientError } from '@/lib/api-client';
import { toast } from 'sonner';
import { ProfileTab, SecurityTab, type SessionItem, type PasskeyItem } from '@/app/studio/profilo/_components';
import { CondominoIbansCard } from '@/components/shared/condomino-ibans-card';

function apiError(err: unknown, fallback: string): string {
  return err instanceof ApiClientError ? err.message : fallback;
}

function useProfileForm(): {
  name: string;
  email: string;
  phone: string;
  saving: boolean;
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  setPhone: (v: string) => void;
  save: () => Promise<void>;
} {
  const auth = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (auth.user) {
      setName(`${auth.user.firstName} ${auth.user.lastName}`.trim());
      setEmail(auth.user.email);
      setPhone(auth.user.phone || '');
    }
  }, [auth.user]);

  const save = async (): Promise<void> => {
    const parts = name.trim().split(/\s+/);
    const firstName = parts[0] ?? '';
    const lastName = parts.slice(1).join(' ');
    setSaving(true);
    try {
      await api('/auth/me', { method: 'PATCH', body: JSON.stringify({ firstName, lastName, phone }) });
      await auth.refreshProfile();
      toast.success('Profilo aggiornato');
    } catch (err) {
      toast.error(apiError(err, 'Errore nel salvataggio'));
    } finally {
      setSaving(false);
    }
  };

  return { name, email, phone, saving, setName, setEmail, setPhone, save };
}

function usePasskeys(): {
  passkeys: PasskeyItem[];
  passkeysLoading: boolean;
  registerPasskey: () => Promise<void>;
  deletePasskey: (id: string, currentPassword: string) => Promise<void>;
} {
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [passkeysLoading, setPasskeysLoading] = useState(true);

  const loadPasskeys = useCallback(async (): Promise<void> => {
    try {
      setPasskeys(await api<PasskeyItem[]>('/auth/me/passkeys'));
    } catch {
      /* ignore */
    } finally {
      setPasskeysLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPasskeys();
  }, [loadPasskeys]);

  const registerPasskey = async (): Promise<void> => {
    try {
      const options = await api<Parameters<typeof startRegistration>[0]['optionsJSON']>('/auth/me/passkeys/register', {
        method: 'POST',
      });
      const credential = await startRegistration({ optionsJSON: options });
      const pkName = prompt('Nome per questa passkey (es. "MacBook Pro")') ?? 'Passkey';
      await api('/auth/me/passkeys/verify', {
        method: 'POST',
        body: JSON.stringify({ response: credential, name: pkName }),
      });
      toast.success('Passkey registrata');
      await loadPasskeys();
    } catch (err) {
      toast.error(apiError(err, 'Errore nella registrazione della passkey'));
    }
  };

  const deletePasskey = async (id: string, currentPassword: string): Promise<void> => {
    try {
      await api(`/auth/me/passkeys/${id}`, {
        method: 'DELETE',
        body: JSON.stringify({ currentPassword }),
      });
      toast.success('Passkey eliminata');
      await loadPasskeys();
    } catch (err) {
      toast.error(apiError(err, 'Errore nella eliminazione'));
    }
  };

  return { passkeys, passkeysLoading, registerPasskey, deletePasskey };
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
    await api('/auth/me/email-2fa', {
      method: 'PATCH',
      body: JSON.stringify({ enabled, currentPassword }),
    });
    toast.success(enabled ? '2FA email attivato' : '2FA email disattivato');
  } catch (err) {
    toast.error(apiError(err, 'Errore nel cambio impostazione 2FA email'));
    throw err;
  }
}

function useSecurity(): {
  sessions: SessionItem[];
  loading: boolean;
  changePassword: (cur: string, next: string) => Promise<void>;
  revokeSession: (id: string) => Promise<void>;
  revokeOtherSessions: () => Promise<void>;
  setupTotp: (currentPassword: string) => Promise<{ qrCode: string }>;
  verifyTotp: (code: string) => Promise<void>;
  disableTotp: (code: string, currentPassword: string) => Promise<void>;
  toggleEmail2fa: (enabled: boolean, currentPassword: string) => Promise<void>;
  passkeys: PasskeyItem[];
  passkeysLoading: boolean;
  registerPasskey: () => Promise<void>;
  deletePasskey: (id: string, currentPassword: string) => Promise<void>;
} {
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

  const revokeOtherSessions = async (): Promise<void> => {
    try {
      const res = await api<{ revoked: number }>('/auth/me/sessions', { method: 'DELETE' });
      toast.success(`Disconnesse ${String(res.revoked)} sessioni`);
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
    revokeOtherSessions,
    setupTotp: setupTotpApi,
    verifyTotp: verifyTotpApi,
    disableTotp: disableTotpApi,
    toggleEmail2fa: toggleEmail2faApi,
    ...pk,
  };
}

function useOwnIbans(role: string | undefined): { iban: string; label?: string }[] {
  const [items, setItems] = useState<{ iban: string; label?: string }[]>([]);
  useEffect(() => {
    if (role !== 'condomino') {
      return;
    }
    api<{ id: string; iban: string; label?: string }[]>('/condomini/me/ibans')
      .then((res) => {
        setItems(res);
      })
      .catch(() => {
        setItems([]);
      });
  }, [role]);
  return items;
}

export default function ConnectProfiloPage(): ReactElement {
  const auth = useAuth();
  const profile = useProfileForm();
  const security = useSecurity();
  const ibans = useOwnIbans(auth.user?.role);

  return (
    <div className="space-y-6">
      <PageHeader title="Profilo" description="Gestisci il tuo account" />
      <ProfileTab
        name={profile.name}
        email={profile.email}
        phone={profile.phone}
        saving={profile.saving}
        onNameChange={profile.setName}
        onEmailChange={profile.setEmail}
        onPhoneChange={profile.setPhone}
        onSave={() => {
          void profile.save();
        }}
      />
      <SecurityTab
        sessions={security.sessions}
        sessionsLoading={security.loading}
        totpEnabled={auth.user?.totpEnabled ?? false}
        email2faEnabled={auth.user?.email2faEnabled ?? false}
        onPasswordChange={security.changePassword}
        onSessionRevoke={security.revokeSession}
        onSessionsRevokeOthers={security.revokeOtherSessions}
        onTotpSetup={security.setupTotp}
        onTotpVerify={security.verifyTotp}
        onTotpDisable={security.disableTotp}
        onEmail2faToggle={security.toggleEmail2fa}
        passkeys={security.passkeys}
        passkeysLoading={security.passkeysLoading}
        onPasskeyRegister={security.registerPasskey}
        onPasskeyDelete={security.deletePasskey}
      />
      {auth.user?.role === 'condomino' && <CondominoIbansCard ibans={ibans} title="I tuoi IBAN" />}
    </div>
  );
}
