import { type ReactElement, useState, useCallback } from 'react';
import { TextField } from '@/components/ui/text-field';
import {
  Save,
  Shield,
  KeyRound,
  Bell,
  Loader2,
  Monitor,
  Smartphone,
  CheckCircle,
  Fingerprint,
  Trash2,
  Plus,
  Lock,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { UiScaleSelect } from '@/components/shared/ui-scale-select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  NAME_MAX,
  NAME_MIN,
  PASSWORD_MAX,
  PASSWORD_MIN,
  PHONE_PATTERN,
  TOTP_LENGTH,
  TOTP_PATTERN,
} from '@/lib/validators';
import { Email2faCard } from './_email-2fa-card';

function PasswordConfirmDialog({
  open,
  title,
  description,
  loading,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  loading: boolean;
  onConfirm: (password: string) => void;
  onCancel: () => void;
}): ReactElement {
  const [password, setPassword] = useState('');
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          onCancel();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-muted-foreground" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <TextField
          label="Password corrente"
          type="password"
          id="confirm-password"
          value={password}
          placeholder="Inserisci la tua password"
          maxLength={PASSWORD_MAX}
          minLength={PASSWORD_MIN}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter' && password.length >= PASSWORD_MIN) {
              onConfirm(password);
            }
          }}
          onChange={(e) => {
            setPassword(e.target.value);
          }}
          inputClassName="mt-1.5"
        />
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            Annulla
          </Button>
          <Button
            onClick={() => {
              onConfirm(password);
            }}
            disabled={loading || password.length < PASSWORD_MIN}
          >
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Conferma
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type PasswordAction = ((password: string) => Promise<void>) | null;

function usePasswordConfirm(): {
  dialog: ReactElement;
  requestPassword: (title: string, desc: string, action: (password: string) => Promise<void>) => void;
} {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<PasswordAction>(null);

  const requestPassword = useCallback((t: string, d: string, a: (pwd: string) => Promise<void>) => {
    setTitle(t);
    setDesc(d);
    setAction(() => a);
    setOpen(true);
  }, []);

  const handleConfirm = useCallback(
    (password: string) => {
      if (!action) {
        return;
      }
      setLoading(true);
      action(password)
        .catch(() => {
          /* handled by caller */
        })
        .finally(() => {
          setLoading(false);
          setOpen(false);
          setAction(null);
        });
    },
    [action],
  );

  const handleCancel = useCallback(() => {
    setOpen(false);
    setAction(null);
  }, []);

  const dialog = (
    <PasswordConfirmDialog
      open={open}
      title={title}
      description={desc}
      loading={loading}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );

  return { dialog, requestPassword };
}

interface ProfileTabProps {
  name: string;
  email: string;
  phone: string;
  saving?: boolean;
  onNameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onSave?: () => void;
}

export function ProfileTab({
  name,
  email,
  phone,
  saving,
  onNameChange,
  onEmailChange,
  onPhoneChange,
  onSave,
}: ProfileTabProps): ReactElement {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Dati Personali</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label="Nome completo"
              type="text"
              value={name}
              maxLength={NAME_MAX * 2 + 1}
              minLength={NAME_MIN * 2 + 1}
              onChange={(e) => {
                onNameChange(e.target.value);
              }}
              inputClassName="mt-1.5"
            />
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => {
                onEmailChange(e.target.value);
              }}
              inputClassName="mt-1.5"
            />
            <TextField
              label="Telefono"
              type="tel"
              value={phone}
              pattern={PHONE_PATTERN}
              onChange={(e) => {
                onPhoneChange(e.target.value);
              }}
              inputClassName="mt-1.5"
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={onSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Salvataggio...' : 'Salva'}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Aspetto</CardTitle>
          <CardDescription>Scegli la dimensione del testo e dei contenuti dell&apos;interfaccia.</CardDescription>
        </CardHeader>
        <CardContent>
          <UiScaleSelect />
        </CardContent>
      </Card>
    </div>
  );
}

export interface SessionItem {
  id: string;
  ip: string;
  userAgent: string;
  createdAt: string;
  lastActive: string;
  current: boolean;
}

interface SecurityTabProps {
  sessions: SessionItem[];
  sessionsLoading?: boolean;
  totpEnabled: boolean;
  email2faEnabled: boolean;
  onPasswordChange?: (currentPassword: string, newPassword: string) => Promise<void>;
  onSessionRevoke?: (sessionId: string) => Promise<void>;
  onSessionsRevokeOthers?: () => Promise<void>;
  onTotpSetup?: (currentPassword: string) => Promise<{ qrCode: string }>;
  onTotpVerify?: (code: string) => Promise<void>;
  onTotpDisable?: (code: string, currentPassword: string) => Promise<void>;
  onEmail2faToggle: (enabled: boolean, currentPassword: string) => Promise<void>;
  passkeys: PasskeyItem[];
  passkeysLoading?: boolean;
  onPasskeyRegister?: () => Promise<void>;
  onPasskeyDelete?: (id: string, currentPassword: string) => Promise<void>;
}

export interface PasskeyItem {
  id: string;
  name: string;
  createdAt: string;
}

function detectBrowser(ua: string): string {
  if (/chrome/i.test(ua)) {
    return 'Chrome';
  }
  if (/safari/i.test(ua)) {
    return 'Safari';
  }
  if (/firefox/i.test(ua)) {
    return 'Firefox';
  }
  return 'Browser';
}

function detectOS(ua: string): string {
  if (/mac/i.test(ua)) {
    return 'MacOS';
  }
  if (/windows/i.test(ua)) {
    return 'Windows';
  }
  if (/iphone/i.test(ua)) {
    return 'iPhone';
  }
  if (/android/i.test(ua)) {
    return 'Android';
  }
  if (/linux/i.test(ua)) {
    return 'Linux';
  }
  return 'Unknown';
}

function parseUserAgent(ua: string): { device: string; icon: React.ElementType } {
  const isMobile = /mobile|iphone|android/i.test(ua);
  return {
    device: `${detectBrowser(ua)} su ${detectOS(ua)}`,
    icon: isMobile ? Smartphone : Monitor,
  };
}

interface TotpCardProps {
  enabled: boolean;
  qrCode: string | null;
  code: string;
  loading: boolean;
  onCodeChange: (v: string) => void;
  onSetup: () => void;
  onVerify: () => void;
  onDisable: () => void;
}

function TotpCardFooter({
  enabled,
  qrCode,
  code,
  loading,
  onSetup,
  onVerify,
  onDisable,
}: Omit<TotpCardProps, 'onCodeChange'>): ReactElement {
  if (qrCode) {
    return (
      <Button onClick={onVerify} disabled={loading || code.length < TOTP_LENGTH}>
        {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Shield className="h-4 w-4 mr-2" />}
        Verifica e Attiva
      </Button>
    );
  }
  if (enabled) {
    return (
      <Button variant="destructive" onClick={onDisable} disabled={loading || code.length < TOTP_LENGTH}>
        Disattiva 2FA
      </Button>
    );
  }
  return (
    <Button variant="outline" onClick={onSetup} disabled={loading}>
      {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
      Configura 2FA
    </Button>
  );
}

function TotpCard({
  enabled,
  qrCode,
  code,
  loading,
  onCodeChange,
  onSetup,
  onVerify,
  onDisable,
}: TotpCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between w-full gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <KeyRound className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <CardTitle className="break-words">Autenticazione a Due Fattori</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">App Authenticator (TOTP)</p>
            </div>
          </div>
          {enabled ? (
            <Badge className="bg-emerald-100 text-emerald-700 shrink-0 whitespace-nowrap self-start">
              <CheckCircle className="h-3 w-3 mr-1" />
              Attivo
            </Badge>
          ) : (
            <Badge variant="secondary" className="shrink-0 whitespace-nowrap self-start">
              Non configurato
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {qrCode && (
          <div className="flex flex-col items-center gap-4 py-4">
            <p className="text-sm text-muted-foreground text-center">
              Scansiona il QR code con la tua app authenticator
            </p>
            <img src={qrCode} alt="QR Code TOTP" className="w-48 h-48" />
            <TextField
              label="Codice di verifica"
              type="text"
              value={code}
              placeholder="000000"
              maxLength={6}
              onChange={(e) => {
                onCodeChange(e.target.value);
              }}
              inputClassName="mt-1.5 text-center text-lg tracking-widest font-mono"
            />
          </div>
        )}
        {enabled && !qrCode && (
          <TextField
            label="Codice per disattivare"
            type="text"
            value={code}
            placeholder="000000"
            inputMode="numeric"
            maxLength={TOTP_LENGTH}
            pattern={TOTP_PATTERN}
            onChange={(e) => {
              onCodeChange(e.target.value);
            }}
            inputClassName="mt-1.5 text-center text-lg tracking-widest font-mono"
          />
        )}
        {!enabled && !qrCode && (
          <p className="text-sm text-muted-foreground">
            Configura l&apos;autenticazione a due fattori per maggiore sicurezza.
          </p>
        )}
      </CardContent>
      <CardFooter>
        <TotpCardFooter
          enabled={enabled}
          qrCode={qrCode}
          code={code}
          loading={loading}
          onSetup={onSetup}
          onVerify={onVerify}
          onDisable={onDisable}
        />
      </CardFooter>
    </Card>
  );
}

function PasskeyList({
  loading,
  passkeys,
  onDelete,
  onRequestPassword,
}: {
  loading?: boolean;
  passkeys: PasskeyItem[];
  onDelete?: (id: string, currentPassword: string) => Promise<void>;
  onRequestPassword: (title: string, desc: string, action: (pwd: string) => Promise<void>) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (passkeys.length === 0) {
    return <p className="text-sm text-muted-foreground">Nessuna passkey registrata.</p>;
  }
  return (
    <div className="space-y-3">
      {passkeys.map((pk) => (
        <div key={pk.id} className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Fingerprint className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{pk.name}</p>
              <p className="text-xs text-muted-foreground">{new Date(pk.createdAt).toLocaleDateString('it-IT')}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (onDelete) {
                onRequestPassword('Elimina passkey', 'Conferma la tua password per rimuovere questa passkey.', (pwd) =>
                  onDelete(pk.id, pwd),
                );
              }
            }}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ))}
    </div>
  );
}

export function SecurityTab({
  sessions,
  sessionsLoading,
  totpEnabled,
  email2faEnabled,
  onPasswordChange,
  onSessionRevoke,
  onSessionsRevokeOthers,
  onTotpSetup,
  onTotpVerify,
  onTotpDisable,
  onEmail2faToggle,
  passkeys,
  passkeysLoading,
  onPasskeyRegister,
  onPasskeyDelete,
}: SecurityTabProps): ReactElement {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingOthers, setRevokingOthers] = useState(false);
  const [totpQr, setTotpQr] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [totpLoading, setTotpLoading] = useState(false);
  const { dialog: passwordDialog, requestPassword } = usePasswordConfirm();

  const handlePasswordChange = async (): Promise<void> => {
    if (!onPasswordChange || !currentPassword || !newPassword) {
      return;
    }
    if (newPassword !== confirmPassword) {
      return;
    }
    setChangingPassword(true);
    try {
      await onPasswordChange(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleRevoke = async (id: string): Promise<void> => {
    if (!onSessionRevoke) {
      return;
    }
    setRevokingId(id);
    try {
      await onSessionRevoke(id);
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeOthers = async (): Promise<void> => {
    if (!onSessionsRevokeOthers) {
      return;
    }
    if (!window.confirm('Disconnettere tutte le altre sessioni? Quella corrente rimarrà attiva.')) {
      return;
    }
    setRevokingOthers(true);
    try {
      await onSessionsRevokeOthers();
    } finally {
      setRevokingOthers(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Cambia Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 max-w-md">
          <TextField
            label="Password attuale"
            type="password"
            value={currentPassword}
            placeholder="Inserisci la password attuale"
            maxLength={PASSWORD_MAX}
            minLength={PASSWORD_MIN}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
            }}
            inputClassName="mt-1.5"
          />
          <TextField
            label="Nuova password"
            type="password"
            value={newPassword}
            placeholder={`Minimo ${String(PASSWORD_MIN)} caratteri`}
            maxLength={PASSWORD_MAX}
            minLength={PASSWORD_MIN}
            onChange={(e) => {
              setNewPassword(e.target.value);
            }}
            inputClassName="mt-1.5"
          />
          <TextField
            label="Conferma password"
            type="password"
            value={confirmPassword}
            placeholder="Conferma la nuova password"
            maxLength={PASSWORD_MAX}
            minLength={PASSWORD_MIN}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
            }}
            inputClassName="mt-1.5"
          />
        </CardContent>
        <CardFooter>
          <Button
            onClick={() => {
              void handlePasswordChange();
            }}
            disabled={
              changingPassword ||
              currentPassword.length < PASSWORD_MIN ||
              newPassword.length < PASSWORD_MIN ||
              newPassword.length > PASSWORD_MAX ||
              newPassword !== confirmPassword
            }
          >
            {changingPassword ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Shield className="h-4 w-4 mr-2" />}
            {changingPassword ? 'Aggiornamento...' : 'Aggiorna'}
          </Button>
        </CardFooter>
      </Card>

      <TotpCard
        enabled={totpEnabled}
        qrCode={totpQr}
        code={totpCode}
        loading={totpLoading}
        onCodeChange={setTotpCode}
        onSetup={() => {
          if (!onTotpSetup) {
            return;
          }
          requestPassword('Configura 2FA', 'Conferma la tua password per attivare il 2FA.', async (password) => {
            setTotpLoading(true);
            try {
              const res = await onTotpSetup(password);
              setTotpQr(res.qrCode);
            } finally {
              setTotpLoading(false);
            }
          });
        }}
        onVerify={() => {
          if (!onTotpVerify) {
            return;
          }
          setTotpLoading(true);
          void onTotpVerify(totpCode)
            .then(() => {
              setTotpQr(null);
              setTotpCode('');
            })
            .finally(() => {
              setTotpLoading(false);
            });
        }}
        onDisable={() => {
          if (!onTotpDisable) {
            return;
          }
          requestPassword('Disattiva 2FA', 'Conferma la tua password per disattivare il 2FA.', async (password) => {
            setTotpLoading(true);
            try {
              await onTotpDisable(totpCode, password);
              setTotpCode('');
            } finally {
              setTotpLoading(false);
            }
          });
        }}
      />

      <Email2faCard enabled={email2faEnabled} onToggle={onEmail2faToggle} />

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between w-full gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Fingerprint className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <CardTitle>Passkey</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Accesso biometrico senza password</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 w-full sm:w-auto"
              onClick={() => {
                if (onPasskeyRegister) {
                  void onPasskeyRegister();
                }
              }}
            >
              <Plus className="h-4 w-4 mr-1" />
              Aggiungi
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <PasskeyList
            loading={passkeysLoading}
            passkeys={passkeys}
            onDelete={onPasskeyDelete}
            onRequestPassword={requestPassword}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle>Sessioni Attive</CardTitle>
          {sessions.filter((s) => !s.current).length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void handleRevokeOthers();
              }}
              disabled={revokingOthers}
            >
              {revokingOthers ? 'Disconnessione...' : 'Disconnetti tutte le altre'}
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {sessionsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-4">
              {sessions.map((session) => {
                const { device, icon: Icon } = parseUserAgent(session.userAgent);
                return (
                  <div key={session.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{device}</p>
                        <p className="text-xs text-muted-foreground truncate">{session.ip}</p>
                      </div>
                    </div>
                    {session.current ? (
                      <Badge variant="secondary" className="shrink-0 whitespace-nowrap">
                        Sessione corrente
                      </Badge>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0"
                        disabled={revokingId === session.id}
                        onClick={() => {
                          void handleRevoke(session.id);
                        }}
                      >
                        {revokingId === session.id ? 'Disconnessione...' : 'Disconnetti'}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      {passwordDialog}
    </div>
  );
}

interface NotificationItem {
  key: string;
  label: string;
  desc: string;
}

interface NotificationTabProps {
  items: NotificationItem[];
  notifications: Record<string, boolean>;
  onToggle: (key: string) => void;
}

export function NotificationTab({ items, notifications, onToggle }: NotificationTabProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Bell className="h-5 w-5 text-primary" />
          </div>
          <CardTitle>Preferenze Notifiche</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {items.map((item) => (
            <div key={item.key} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <Switch
                checked={notifications[item.key] ?? false}
                onCheckedChange={() => {
                  onToggle(item.key);
                }}
              />
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">Le modifiche vengono salvate automaticamente.</p>
      </CardFooter>
    </Card>
  );
}
