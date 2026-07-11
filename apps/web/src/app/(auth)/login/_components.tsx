'use client';

import { type ReactElement, type RefObject, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, QrCode, Loader2, Monitor, Smartphone, Fingerprint, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth, getDashboardPath, type Session } from '@/context/auth-context';
import { ApiClientError } from '@/lib/api-client';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/ui/form-field';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { validators } from '@/lib/validators';
import { cn } from '@/lib/utils';

const ROLES = [
  { value: 'admin', label: 'Amministratore', path: '/studio/dashboard' },
  { value: 'staff', label: 'Staff', path: '/studio/dashboard' },
  { value: 'condomino', label: 'Condomino', path: '/connect/home' },
  { value: 'fornitore', label: 'Fornitore', path: '/fornitore/dashboard' },
  { value: 'superuser', label: 'Superuser', path: '/admin/dashboard' },
] as const;

export { ROLES };

export type LoginStep = 'login' | 'sessions' | '2fa';

const emailRule = validators.compose(validators.required(), validators.email());

export function LoginForm({
  email,
  password,
  isSubmitting,
  isPasskeyLoading,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onPasskeyLogin,
}: {
  email: string;
  password: string;
  isSubmitting: boolean;
  isPasskeyLoading: boolean;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSubmit: (e: React.SyntheticEvent) => void;
  onPasskeyLogin: () => void;
}): ReactElement {
  const busy = isSubmitting || isPasskeyLoading;
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const emailError = useMemo(() => emailRule(email), [email]);
  const passwordError = useMemo(() => validators.required()(password), [password]);

  function readDomField(id: string, current: string, setter: (v: string) => void): string {
    const el = document.getElementById(id) as HTMLInputElement | null;
    const domVal = el?.value ?? '';
    if (domVal && domVal !== current) {
      setter(domVal);
    }
    return domVal || current;
  }

  function handleSubmitClick(e: React.SyntheticEvent): void {
    setEmailTouched(true);
    setPasswordTouched(true);
    const syncedEmail = readDomField('email', email, onEmailChange);
    const syncedPwd = readDomField('password', password, onPasswordChange);
    const invalid = Boolean(emailRule(syncedEmail)) || Boolean(validators.required()(syncedPwd));
    if (invalid) {
      e.preventDefault();
      return;
    }
    onSubmit(e);
  }

  return (
    <form noValidate onSubmit={handleSubmitClick} className="flex flex-col gap-4">
      <FormField label="Email" htmlFor="email" required error={emailError} touched={emailTouched}>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="mario.rossi@email.it"
          value={email}
          onChange={(e) => {
            onEmailChange(e.currentTarget.value);
          }}
          onInput={(e) => {
            onEmailChange((e.currentTarget as HTMLInputElement).value);
          }}
          onBlur={() => {
            setEmailTouched(true);
          }}
          aria-invalid={Boolean(emailError) && emailTouched}
          autoComplete="email"
        />
      </FormField>
      <FormField label="Password" htmlFor="password" required error={passwordError} touched={passwordTouched}>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="La tua password"
          value={password}
          onChange={(e) => {
            onPasswordChange(e.currentTarget.value);
          }}
          onInput={(e) => {
            onPasswordChange((e.currentTarget as HTMLInputElement).value);
          }}
          onBlur={() => {
            setPasswordTouched(true);
          }}
          aria-invalid={Boolean(passwordError) && passwordTouched}
          autoComplete="current-password"
        />
      </FormField>
      <Button type="submit" size="lg" className="w-full mt-2" disabled={busy}>
        {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <LogIn className="h-4 w-4 mr-2" />}
        {isSubmitting ? 'Accesso in corso...' : 'Accedi'}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full gap-2"
        disabled={busy}
        onClick={onPasskeyLogin}
      >
        {isPasskeyLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
        {isPasskeyLoading ? 'Verifica in corso...' : 'Accedi con passkey'}
      </Button>
      <div className="flex items-center justify-between">
        <Link href="/recupera-password" className="text-sm text-muted-foreground hover:text-primary transition-colors">
          Password dimenticata?
        </Link>
        <Link href="/registrazione" className="text-sm text-primary font-medium hover:underline">
          Crea un account
        </Link>
      </div>
      <div className="relative py-3">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-background px-3 text-xs text-muted-foreground">oppure</span>
        </div>
      </div>
      <Link href="/attivazione">
        <Button variant="outline" className="w-full gap-2" type="button">
          <QrCode className="h-4 w-4 shrink-0" />
          Attiva condomino
        </Button>
      </Link>
    </form>
  );
}

export function DemoRoleSelector({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (role: string) => void;
}): ReactElement {
  return (
    <div className="mt-6 pt-6 border-t border-border">
      <p className="text-xs text-muted-foreground text-center mb-3 uppercase tracking-wider font-medium">
        Accesso demo
      </p>
      <div className="flex flex-wrap gap-2 justify-center">
        {ROLES.map((role) => (
          <button
            key={role.value}
            type="button"
            onClick={() => {
              onSelect(role.value);
            }}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
              selected === role.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/70',
            )}
          >
            {role.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SessionsStep({
  sessions,
  isConfirming,
  onConfirm,
  onCancel,
}: {
  sessions: Session[];
  isConfirming: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}): ReactElement {
  return (
    <div className="space-y-5">
      <div className="space-y-3 max-h-[420px] overflow-y-auto">
        {sessions.map((s) => (
          <div key={s.id} className="flex items-start gap-3 p-3 rounded-lg border text-sm">
            {s.userAgent.toLowerCase().includes('mobile') ? (
              <Smartphone className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
            ) : (
              <Monitor className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{s.userAgent}</p>
              <p className="text-xs text-muted-foreground">
                IP: {s.ip} &middot; Ultimo accesso: {new Date(s.lastActive).toLocaleString('it-IT')}
              </p>
            </div>
            {s.current && (
              <Badge variant="secondary" className="text-xs shrink-0">
                Corrente
              </Badge>
            )}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isConfirming}>
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Annulla
        </Button>
        <Button type="button" size="lg" onClick={onConfirm} disabled={isConfirming}>
          {isConfirming && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {isConfirming ? 'Disconnessione...' : 'Disconnetti e accedi'}
        </Button>
      </div>
    </div>
  );
}

export function TwoFactorStep({
  isVerifying,
  onVerify,
  onCancel,
}: {
  isVerifying: boolean;
  onVerify: (code: string) => void;
  onCancel: () => void;
}): ReactElement {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, value: string): void => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = [...digits];
      chars.forEach((c, i) => {
        if (index + i < 6) {
          next[index + i] = c;
        }
      });
      setDigits(next);
      const focusIndex = Math.min(index + chars.length, 5);
      inputRefs.current[focusIndex]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent): void => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    onVerify(digits.join(''));
  };

  const incomplete = digits.some((d) => d === '');

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      <OtpInputGroup digits={digits} inputRefs={inputRefs} onChange={handleChange} onKeyDown={handleKeyDown} />
      <div className="flex items-center justify-between gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isVerifying}>
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Annulla
        </Button>
        <Button type="submit" size="lg" disabled={incomplete || isVerifying}>
          {isVerifying && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {isVerifying ? 'Verifica...' : 'Verifica'}
        </Button>
      </div>
    </form>
  );
}

function OtpInputGroup({
  digits,
  inputRefs,
  onChange,
  onKeyDown,
}: {
  digits: string[];
  inputRefs: RefObject<(HTMLInputElement | null)[]>;
  onChange: (index: number, value: string) => void;
  onKeyDown: (index: number, e: React.KeyboardEvent) => void;
}): ReactElement {
  const handlePaste = (e: React.ClipboardEvent): void => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 1) {
      e.preventDefault();
      onChange(0, pasted);
    }
  };

  return (
    <div className="flex justify-center gap-3" onPaste={handlePaste}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            inputRefs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={(e) => {
            onChange(i, e.target.value.replace(/\D/, ''));
          }}
          onKeyDown={(e) => {
            onKeyDown(i, e);
          }}
          className="w-12 h-14 text-center text-xl font-semibold rounded-xl border bg-background focus:outline-none focus:ring-2 focus:ring-primary transition-shadow"
        />
      ))}
    </div>
  );
}

function showError(err: unknown, fallback: string): void {
  if (err instanceof ApiClientError) {
    return;
  }
  toast.error(fallback);
}

export interface LoginState {
  step: LoginStep;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  selectedRole: string;
  setSelectedRole: (v: string) => void;
  isMock: boolean;
  isSubmitting: boolean;
  isPasskeyLoading: boolean;
  activeSessions: Session[];
  isConfirming: boolean;
  isVerifying: boolean;
  handleSubmit: (e: React.SyntheticEvent) => Promise<void>;
  handleSessionConfirm: () => Promise<void>;
  handlePasskeyLogin: () => Promise<void>;
  handleVerify2FA: (code: string) => Promise<void>;
  goBackToLogin: () => void;
}

export function useLoginHandlers(): LoginState {
  const [step, setStep] = useState<LoginStep>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('admin');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);
  const [activeSessions, setActiveSessions] = useState<Session[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const auth = useAuth();
  const router = useRouter();
  const isMock = process.env.NEXT_PUBLIC_MOCK_API === 'true';

  const handlePostLogin = async (result: { requiresRoleChoice?: boolean; roleChoices?: unknown }): Promise<void> => {
    if (result.requiresRoleChoice && Array.isArray(result.roleChoices) && result.roleChoices.length > 1) {
      sessionStorage.setItem('roleChoices', JSON.stringify(result.roleChoices));
      router.push('/scegli-ruolo');
      return;
    }
    const profile = await auth.refreshProfile();
    router.push(getDashboardPath(profile?.role ?? 'admin'));
  };

  const handleSubmit = async (e: React.SyntheticEvent): Promise<void> => {
    e.preventDefault();
    if (isMock) {
      router.push(ROLES.find((r) => r.value === selectedRole)?.path ?? '/studio/dashboard');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await auth.login(email, password);
      if (result.requires2FA) {
        setTwoFactorToken(result.accessToken);
        setStep('2fa');
        return;
      }
      if (result.requiresSessionConfirm && result.activeSessions) {
        setActiveSessions(result.activeSessions);
        setStep('sessions');
        return;
      }
      await handlePostLogin(result);
    } catch (err) {
      showError(err, 'Errore durante il login');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSessionConfirm = async (): Promise<void> => {
    setIsConfirming(true);
    try {
      const result = await auth.loginConfirm(email, password, true);
      await handlePostLogin(result);
    } catch (err) {
      showError(err, 'Errore durante la conferma');
    } finally {
      setIsConfirming(false);
    }
  };

  const handlePasskeyLogin = async (): Promise<void> => {
    setIsPasskeyLoading(true);
    try {
      const result = await auth.loginPasskey(email || undefined);
      await handlePostLogin(result);
    } catch (err) {
      showError(err, 'Errore durante il login con passkey');
    } finally {
      setIsPasskeyLoading(false);
    }
  };

  const handleVerify2FA = async (code: string): Promise<void> => {
    if (!twoFactorToken) {
      toast.error('Token di verifica mancante');
      return;
    }
    setIsVerifying(true);
    try {
      const result = await auth.verify2FA(twoFactorToken, code);
      await handlePostLogin(result);
    } catch (err) {
      showError(err, 'Codice non valido, riprova');
    } finally {
      setIsVerifying(false);
    }
  };

  const goBackToLogin = (): void => {
    setStep('login');
    setActiveSessions([]);
    setTwoFactorToken('');
  };

  return {
    step,
    email,
    setEmail,
    password,
    setPassword,
    selectedRole,
    setSelectedRole,
    isMock,
    isSubmitting,
    isPasskeyLoading,
    activeSessions,
    isConfirming,
    isVerifying,
    handleSubmit,
    handleSessionConfirm,
    handlePasskeyLogin,
    handleVerify2FA,
    goBackToLogin,
  };
}
