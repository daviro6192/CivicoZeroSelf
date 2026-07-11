'use client';

import { type ReactElement, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { api, ApiClientError } from '@/lib/api-client';

import { TextField } from '@/components/ui/text-field';
function SentConfirmation({ email }: { email: string }): ReactElement {
  const router = useRouter();
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
        <CheckCircle className="h-8 w-8 text-emerald-500" />
      </div>
      <p className="text-sm text-muted-foreground text-center">
        Abbiamo inviato un link di recupero a <span className="font-medium text-foreground">{email}</span>.
        <br />
        Segui le istruzioni nell&apos;email per reimpostare la tua password.
      </p>
      <Button
        variant="outline"
        size="lg"
        className="w-full mt-2"
        onClick={() => {
          router.push('/login');
        }}
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Torna al login
      </Button>
    </div>
  );
}

function RecuperaForm({
  email,
  isSubmitting,
  onEmailChange,
  onTurnstileToken,
  onSubmit,
}: {
  email: string;
  isSubmitting: boolean;
  onEmailChange: (v: string) => void;
  onTurnstileToken: (v: string) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}): ReactElement {
  const router = useRouter();
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <TextField
        label="Email"
        type="email"
        id="email"
        value={email}
        placeholder="mario.rossi@email.it"
        onChange={(e) => {
          onEmailChange(e.target.value);
        }}
        required
      />

      {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && (
        <div className="flex justify-center">
          <Turnstile
            siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
            onSuccess={onTurnstileToken}
            onError={() => {
              toast.error('Verifica anti-bot fallita, riprova');
            }}
          />
        </div>
      )}

      <Button type="submit" size="lg" className="w-full mt-2" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Mail className="h-4 w-4 mr-2" />}
        {isSubmitting ? 'Invio in corso...' : 'Invia link di recupero'}
      </Button>

      <div className="text-center">
        <button
          type="button"
          onClick={() => {
            router.push('/login');
          }}
          className="inline-flex items-center gap-2 text-sm text-primary hover:underline font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Torna al login
        </button>
      </div>
    </form>
  );
}

export default function RecuperaPasswordPage(): ReactElement {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email, turnstileToken }),
      });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiClientError) {
      } else {
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthSplitShell>
      <div className="mb-6">
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">
          {sent ? 'Email inviata' : 'Password dimenticata'}
        </h2>
        <p className="text-sm text-muted-foreground mt-1.5">
          {sent ? 'Controlla la tua casella di posta' : 'Inserisci la tua email per ricevere il link di recupero'}
        </p>
      </div>
      {sent ? (
        <SentConfirmation email={email} />
      ) : (
        <RecuperaForm
          email={email}
          isSubmitting={isSubmitting}
          onEmailChange={setEmail}
          onTurnstileToken={setTurnstileToken}
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
        />
      )}
    </AuthSplitShell>
  );
}
