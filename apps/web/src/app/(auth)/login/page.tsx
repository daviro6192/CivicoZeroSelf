'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { AuthStepIndicator } from '@/components/shared/auth-step-indicator';
import {
  DemoRoleSelector,
  LoginForm,
  type LoginState,
  type LoginStep,
  SessionsStep,
  TwoFactorStep,
  useLoginHandlers,
} from './_components';

export default function LoginPage(): ReactElement {
  const h = useLoginHandlers();
  return (
    <AuthSplitShell>
      {h.step === 'login' && <LoginView handlers={h} />}
      {h.step === 'sessions' && <SessionsView handlers={h} />}
      {h.step === '2fa' && <TwoFactorView handlers={h} />}
    </AuthSplitShell>
  );
}

function LoginView({ handlers }: { handlers: LoginState }): ReactElement {
  return (
    <>
      <div className="mb-6">
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Bentornato</h2>
        <p className="text-sm text-muted-foreground mt-1.5">
          Accedi alla tua area riservata. Non hai un account?{' '}
          <Link href="/registrazione" className="text-primary font-medium hover:underline">
            Registrati
          </Link>
        </p>
      </div>
      <LoginForm
        email={handlers.email}
        password={handlers.password}
        isSubmitting={handlers.isSubmitting}
        isPasskeyLoading={handlers.isPasskeyLoading}
        onEmailChange={handlers.setEmail}
        onPasswordChange={handlers.setPassword}
        onSubmit={(e) => {
          void handlers.handleSubmit(e);
        }}
        onPasskeyLogin={() => {
          void handlers.handlePasskeyLogin();
        }}
      />
      {handlers.isMock && <DemoRoleSelector selected={handlers.selectedRole} onSelect={handlers.setSelectedRole} />}
    </>
  );
}

function SessionsView({ handlers }: { handlers: LoginState }): ReactElement {
  return (
    <>
      <SecondaryStepHeader
        step={handlers.step}
        title="Sessioni attive"
        subtitle="Hai già raggiunto il numero massimo di sessioni attive. Disconnetti le altre sessioni per continuare."
      />
      <SessionsStep
        sessions={handlers.activeSessions}
        isConfirming={handlers.isConfirming}
        onConfirm={() => {
          void handlers.handleSessionConfirm();
        }}
        onCancel={handlers.goBackToLogin}
      />
    </>
  );
}

function TwoFactorView({ handlers }: { handlers: LoginState }): ReactElement {
  return (
    <>
      <SecondaryStepHeader
        step={handlers.step}
        title="Verifica in due passaggi"
        subtitle="Inserisci il codice a 6 cifre dalla tua app di autenticazione."
      />
      <TwoFactorStep
        isVerifying={handlers.isVerifying}
        onVerify={(code) => {
          void handlers.handleVerify2FA(code);
        }}
        onCancel={handlers.goBackToLogin}
      />
    </>
  );
}

function SecondaryStepHeader({
  step,
  title,
  subtitle,
}: {
  step: LoginStep;
  title: string;
  subtitle: string;
}): ReactElement {
  const labels = step === 'sessions' ? ['Accesso', 'Sessioni'] : ['Accesso', 'Verifica'];
  return (
    <>
      <div className="mb-8">
        <AuthStepIndicator steps={labels} current={2} />
      </div>
      <div className="mb-6">
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground mt-1.5">{subtitle}</p>
      </div>
    </>
  );
}
