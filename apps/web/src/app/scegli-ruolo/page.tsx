'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Briefcase, Home, Building2, Shield, ChevronRight, Loader2, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth, getDashboardPath, type RoleChoice } from '@/context/auth-context';
import { toast } from 'sonner';

const ROLE_ICONS: Record<string, LucideIcon> = {
  admin: Briefcase,
  staff: Briefcase,
  condomino: Home,
  supplier: Building2,
  superuser: Shield,
};

function ChoiceCard({
  choice,
  loading,
  disabled,
  onSelect,
}: {
  choice: RoleChoice;
  loading: boolean;
  disabled: boolean;
  onSelect: () => void;
}): ReactElement {
  const Icon = ROLE_ICONS[choice.role] ?? Briefcase;
  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer">
      <CardContent className="p-0">
        <Button
          variant="ghost"
          className="w-full justify-between h-auto py-4 px-5"
          disabled={disabled}
          onClick={onSelect}
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold">{choice.label}</p>
              {choice.studioName && <p className="text-xs text-muted-foreground">{choice.studioName}</p>}
            </div>
          </div>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function ChooseRolePage(): ReactElement {
  const router = useRouter();
  const auth = useAuth();
  const [choices, setChoices] = useState<RoleChoice[]>([]);
  const [submitting, setSubmitting] = useState<string | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('roleChoices');
    if (!raw) {
      router.push('/login');
      return;
    }
    try {
      const parsed = JSON.parse(raw) as RoleChoice[];
      if (parsed.length < 2) {
        router.push(getDashboardPath(parsed[0]?.role ?? 'admin'));
        return;
      }
      setChoices(parsed);
    } catch {
      router.push('/login');
    }
  }, [router]);

  const handleChoose = async (role: string): Promise<void> => {
    setSubmitting(role);
    try {
      await auth.switchRole(role);
      sessionStorage.removeItem('roleChoices');
      const profile = await auth.refreshProfile();
      router.push(getDashboardPath(profile?.role ?? role));
    } catch {
      toast.error('Errore nel cambio ruolo, riprova');
      setSubmitting(null);
    }
  };

  if (choices.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-muted/30">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold mb-2">Scegli un&apos;area</h1>
          <p className="text-sm text-muted-foreground">Il tuo account ha più ruoli attivi. Da quale vuoi entrare?</p>
        </div>
        <div className="space-y-3">
          {choices.map((c) => (
            <ChoiceCard
              key={`${c.role}-${c.studioId ?? 'none'}`}
              choice={c}
              loading={submitting === c.role}
              disabled={submitting !== null}
              onSelect={() => {
                void handleChoose(c.role);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
