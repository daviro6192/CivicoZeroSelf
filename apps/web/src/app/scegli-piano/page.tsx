'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, Crown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api-client';

import type { PlanResponseDto } from '@civicozero/shared/dto/plans';
import { useAuth, getDashboardPath } from '@/context/auth-context';

function buildFeatures(c: PlanResponseDto['config']): Array<{ name: string; ok: boolean }> {
  return [
    { name: `Fino a ${String(c.maxBuildings)} immobili`, ok: true },
    { name: 'Gestione condomini', ok: true },
    { name: `Documenti (${String(c.maxStorageMb)} MB)`, ok: true },
    { name: 'Ticketing', ok: c.moduleTicketing },
    { name: 'Finanza completa', ok: c.moduleFinance },
    { name: 'Gestione morosità', ok: c.moduleDelinquency },
    { name: 'Assemblee con quorum', ok: c.moduleAssemblies },
    { name: 'Comunicazioni email', ok: c.moduleCommunications },
    { name: 'AI', ok: c.moduleAi },
  ];
}

function PlanCard({
  plan,
  recommended,
  onSelect,
}: {
  plan: PlanResponseDto;
  recommended: boolean;
  onSelect: () => void;
}): ReactElement {
  const features = buildFeatures(plan.config);
  const isFree = plan.price === 0;

  return (
    <div
      className={`rounded-2xl border bg-white p-6 sm:p-8 flex flex-col min-w-0 ${recommended ? 'ring-2 ring-primary shadow-lg' : ''}`}
    >
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
          {recommended && (
            <Badge className="bg-primary text-white whitespace-nowrap">
              <Crown className="h-3 w-3 mr-1" />
              Consigliato
            </Badge>
          )}
        </div>
        <p className="text-sm text-gray-500">{isFree ? 'Perfetto per iniziare' : 'Per studi professionali'}</p>
      </div>

      <div className="mb-8 flex flex-wrap items-baseline gap-x-1">
        <span className="text-4xl sm:text-5xl font-extrabold text-gray-900 break-words">
          {isFree ? 'Gratis' : `\u20AC${plan.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`}
        </span>
        {!isFree && <span className="text-gray-500">/ mese</span>}
      </div>

      <ul className="space-y-3 mb-8 flex-1">
        {features.map((f) => (
          <li key={f.name} className="flex items-center gap-3">
            {f.ok ? (
              <Check className="h-4 w-4 text-emerald-500 shrink-0" />
            ) : (
              <X className="h-4 w-4 text-gray-300 shrink-0" />
            )}
            <span className={`text-sm ${f.ok ? 'text-gray-700' : 'text-gray-400'}`}>{f.name}</span>
          </li>
        ))}
      </ul>

      <Button size="lg" variant={recommended ? 'default' : 'outline'} className="w-full" onClick={onSelect}>
        {recommended && <Crown className="h-4 w-4 mr-2" />}
        {isFree ? 'Inizia Gratis' : 'Prova Pro Gratis'}
      </Button>
    </div>
  );
}

export default function ScegliPianoPage(): ReactElement {
  const router = useRouter();
  const auth = useAuth();
  const [plans, setPlans] = useState<PlanResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void api<PlanResponseDto[]>('/plans')
      .then(setPlans)
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleSelect = useCallback((): void => {
    if (auth.isAuthenticated && auth.user) {
      router.push(getDashboardPath(auth.user.role));
    } else {
      router.push('/registrazione');
    }
  }, [auth, router]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const freePlan = plans.find((p) => p.isDefault);
  const proPlan = plans.find((p) => !p.isDefault && p.price > 0);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-white mb-3">Scegli il tuo piano</h2>
        <p className="text-gray-300">Inizia gratis e passa a Pro quando vuoi</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto px-6">
        {freePlan && <PlanCard plan={freePlan} recommended={false} onSelect={handleSelect} />}
        {proPlan && <PlanCard plan={proPlan} recommended={true} onSelect={handleSelect} />}
      </div>
    </div>
  );
}
