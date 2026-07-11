'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, UserPlus, ArrowLeft } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { useAuth } from '@/context/auth-context';

interface UpgradePrefill {
  email: string;
  studioName: string;
  firstName?: string;
  lastName?: string;
}

interface UpgradeFormProps {
  password: string;
  setPassword: (v: string) => void;
  studioName: string;
  setStudioName: (v: string) => void;
  siteKey?: string;
  setTurnstileToken: (v: string) => void;
  submitting: boolean;
  onSubmit: (e: React.SyntheticEvent) => void;
}

function UpgradeForm(p: UpgradeFormProps): ReactElement {
  return (
    <form noValidate onSubmit={p.onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="upgrade-password">Password attuale dell&apos;account</Label>
        <Input
          id="upgrade-password"
          type="password"
          value={p.password}
          onChange={(e) => { p.setPassword(e.target.value); }}
          placeholder="La tua password attuale"
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="upgrade-studio">Nome dello studio</Label>
        <Input
          id="upgrade-studio"
          value={p.studioName}
          onChange={(e) => { p.setStudioName(e.target.value); }}
          placeholder="Studio Rossi"
          required
        />
      </div>
      {p.siteKey && (
        <div className="flex justify-center">
          <Turnstile
            siteKey={p.siteKey}
            onSuccess={p.setTurnstileToken}
            onError={() => toast.error('Verifica anti-bot fallita, riprova')}
          />
        </div>
      )}
      <div className="flex items-center justify-between gap-3 pt-2">
        <Button asChild type="button" variant="outline" disabled={p.submitting}>
          <Link href="/registrazione">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Annulla
          </Link>
        </Button>
        <Button type="submit" size="lg" disabled={p.submitting}>
          {p.submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
          {p.submitting ? 'Aggiunta in corso...' : 'Aggiungi area amministratore'}
        </Button>
      </div>
    </form>
  );
}

export default function UpgradeRegistrationPage(): ReactElement {
  const router = useRouter();
  const auth = useAuth();
  const [prefill, setPrefill] = useState<UpgradePrefill | null>(null);
  const [password, setPassword] = useState('');
  const [studioName, setStudioName] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    const raw = sessionStorage.getItem('upgradeRegistration');
    if (!raw) {
      router.push('/registrazione');
      return;
    }
    try {
      const parsed = JSON.parse(raw) as UpgradePrefill;
      setPrefill(parsed);
      setStudioName(parsed.studioName);
    } catch {
      router.push('/registrazione');
    }
  }, [router]);

  const handleSubmit = async (e: React.SyntheticEvent): Promise<void> => {
    e.preventDefault();
    if (!prefill) {
      return;
    }
    if (!password) {
      toast.error("Inserisci la password attuale dell'account esistente");
      return;
    }
    if (!studioName.trim()) {
      toast.error('Inserisci il nome dello studio');
      return;
    }
    if (siteKey && !turnstileToken) {
      toast.error('Verifica anti-bot in corso');
      return;
    }
    setSubmitting(true);
    try {
      await auth.upgradeToAdmin({
        email: prefill.email,
        password,
        studioName,
        firstName: prefill.firstName,
        lastName: prefill.lastName,
        turnstileToken: turnstileToken || 'skip',
      });
      sessionStorage.removeItem('upgradeRegistration');
      await auth.refreshProfile();
      router.push('/scegli-piano');
    } catch {
      setSubmitting(false);
    }
  };

  if (!prefill) {
    return (
      <AuthSplitShell>
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </AuthSplitShell>
    );
  }

  return (
    <AuthSplitShell>
      <div className="mb-6">
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Aggiungi area amministratore</h2>
        <p className="text-sm text-muted-foreground mt-1.5">
          L&apos;email <span className="font-medium">{prefill.email}</span> è già registrata con un altro ruolo
          (condomino o fornitore). Aggiungi qui un nuovo studio: manterrai la stessa password e potrai accedere a
          entrambe le aree dallo stesso account.
        </p>
      </div>
      <UpgradeForm
        password={password}
        setPassword={setPassword}
        studioName={studioName}
        setStudioName={setStudioName}
        siteKey={siteKey}
        setTurnstileToken={setTurnstileToken}
        submitting={submitting}
        onSubmit={(e) => void handleSubmit(e)}
      />
    </AuthSplitShell>
  );
}
