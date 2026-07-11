'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/page-header';
import { useAuth } from '@/context/auth-context';
import { startRegistration } from '@simplewebauthn/browser';
import { api, ApiClientError } from '@/lib/api-client';
import { toast } from 'sonner';
import { ProfileTab, SecurityTab, NotificationTab, type SessionItem, type PasskeyItem } from './_components';

const notificationItems = [
  { key: 'ticket', label: 'Ticket', desc: 'Ricevi una notifica quando viene aperto o aggiornato un ticket.' },
  { key: 'rate', label: 'Rate', desc: 'Notifica quando un condomino effettua un pagamento o una rata scade.' },
  { key: 'assembly', label: 'Assemblee', desc: 'Promemoria per le assemblee in programma.' },
  { key: 'document', label: 'Documenti', desc: 'Notifica quando viene caricato un nuovo documento.' },
  { key: 'communication', label: 'Comunicazioni', desc: 'Notifica per nuove comunicazioni inviate.' },
  { key: 'maintenance', label: 'Interventi', desc: 'Aggiornamenti sugli interventi in corso.' },
  { key: 'delinquency', label: 'Morosità', desc: 'Avvisi su situazioni di morosita.' },
  { key: 'payment', label: 'Pagamenti', desc: 'Conferme di pagamento ricevuto.' },
];

function showError(err: unknown, fallback: string): void {
  if (err instanceof ApiClientError) {
    return;
  }
  toast.error(fallback);
}

interface ProfileFormState {
  name: string;
  email: string;
  phone: string;
  saving: boolean;
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  setPhone: (v: string) => void;
  save: () => Promise<void>;
}

function useProfileForm(): ProfileFormState {
  const auth = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (auth.user) {
      setName(`${auth.user.firstName} ${auth.user.lastName}`.trim());
      setEmail(auth.user.email);
      setPhone(auth.user.phone ?? '');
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
      showError(err, 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  return { name, email, phone, saving, setName, setEmail, setPhone, save };
}

interface PasskeysState {
  passkeys: PasskeyItem[];
  passkeysLoading: boolean;
  registerPasskey: () => Promise<void>;
  deletePasskey: (id: string, currentPassword: string) => Promise<void>;
}

function usePasskeys(): PasskeysState {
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
      const name = prompt('Nome per questa passkey (es. "MacBook Pro")') ?? 'Passkey';
      await api('/auth/me/passkeys/verify', {
        method: 'POST',
        body: JSON.stringify({ response: credential, name }),
      });
      toast.success('Passkey registrata');
      await loadPasskeys();
    } catch (err) {
      console.error('Passkey registration error:', err);
      showError(err, 'Errore nella registrazione della passkey');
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
      showError(err, 'Errore nella eliminazione');
    }
  };

  return { passkeys, passkeysLoading, registerPasskey, deletePasskey };
}

interface SecurityState {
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
}

async function changePassword(cur: string, next: string): Promise<void> {
  try {
    await api('/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword: cur, newPassword: next }),
    });
    toast.success('Password aggiornata');
  } catch (err) {
    showError(err, 'Errore nel cambio password');
    throw err;
  }
}

async function setupTotp(currentPassword: string): Promise<{ qrCode: string }> {
  return api<{ qrCode: string }>('/auth/me/totp/setup', {
    method: 'POST',
    body: JSON.stringify({ currentPassword }),
  });
}

async function verifyTotp(code: string): Promise<void> {
  try {
    await api('/auth/me/totp/verify', { method: 'POST', body: JSON.stringify({ code }) });
    toast.success('2FA attivato');
  } catch (err) {
    showError(err, 'Codice non valido');
    throw err;
  }
}

async function disableTotp(code: string, currentPassword: string): Promise<void> {
  try {
    await api('/auth/me/totp', { method: 'DELETE', body: JSON.stringify({ code, currentPassword }) });
    toast.success('2FA disattivato');
  } catch (err) {
    showError(err, 'Codice non valido');
    throw err;
  }
}

async function toggleEmail2fa(enabled: boolean, currentPassword: string): Promise<void> {
  try {
    await api('/auth/me/email-2fa', {
      method: 'PATCH',
      body: JSON.stringify({ enabled, currentPassword }),
    });
    toast.success(enabled ? 'Verifica email attivata' : 'Verifica email disattivata');
  } catch (err) {
    showError(err, 'Errore nel cambio impostazione');
    throw err;
  }
}

function useSecurity(): SecurityState {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const pk = usePasskeys();

  const loadSessions = useCallback(async (): Promise<void> => {
    try {
      setSessions(await api<SessionItem[]>('/auth/me/sessions'));
    } catch {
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
      showError(err, 'Errore nella disconnessione');
    }
  };

  const revokeOtherSessions = async (): Promise<void> => {
    try {
      const res = await api<{ revoked: number }>('/auth/me/sessions', { method: 'DELETE' });
      toast.success(`Disconnesse ${String(res.revoked)} sessioni`);
      await loadSessions();
    } catch (err) {
      showError(err, 'Errore nella disconnessione');
    }
  };

  return {
    sessions,
    loading,
    changePassword,
    revokeSession,
    revokeOtherSessions,
    setupTotp,
    verifyTotp,
    disableTotp,
    toggleEmail2fa,
    ...pk,
  };
}

export default function ProfilePage(): ReactElement {
  const auth = useAuth();
  const profile = useProfileForm();
  const security = useSecurity();
  const [notifications, setNotifications] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void api<Array<{ notificationType: string; channelEmail: boolean }>>('/notifications/preferences')
      .then((prefs) => {
        const map: Record<string, boolean> = {};
        for (const p of prefs) {
          map[p.notificationType] = p.channelEmail;
        }
        setNotifications(map);
      })
      .catch(() => {});
  }, []);

  const toggleNotification = (key: string): void => {
    const newVal = !notifications[key];
    setNotifications((prev) => ({ ...prev, [key]: newVal }));
    void api('/notifications/preferences', {
      method: 'PATCH',
      body: JSON.stringify([{ notificationType: key, channelApp: true, channelEmail: newVal, channelSms: false }]),
    }).catch(() => {});
  };

  return (
    <div>
      <PageHeader title="Profilo" description="Gestisci il tuo account e le preferenze" />
      <Tabs defaultValue="profilo" className="space-y-6">
        <TabsList>
          <TabsTrigger value="profilo">Profilo</TabsTrigger>
          <TabsTrigger value="sicurezza">Sicurezza</TabsTrigger>
          <TabsTrigger value="notifiche">Notifiche</TabsTrigger>
        </TabsList>
        <TabsContent value="profilo">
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
        </TabsContent>
        <TabsContent value="sicurezza">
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
        </TabsContent>
        <TabsContent value="notifiche">
          <NotificationTab items={notificationItems} notifications={notifications} onToggle={toggleNotification} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
