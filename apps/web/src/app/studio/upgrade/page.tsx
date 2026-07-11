'use client';

import { type ReactElement, useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2, AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { PlanCards } from '@/components/shared/plan-cards';
import { api } from '@/lib/api-client';

import type { PlanResponseDto } from '@civicozero/shared/dto/plans';

const REASON_MESSAGES: Record<string, string> = {
  'buildings-limit': 'Hai raggiunto il limite di immobili del tuo piano. Passa a Pro per crearne altri.',
  'staff-limit': 'Hai raggiunto il limite di staff del tuo piano. Passa a Pro per invitare altri membri.',
  'storage-limit': 'Hai esaurito lo spazio documenti. Passa a Pro per più storage.',
};

function ReasonBanner({ reason }: { reason: string | null }): ReactElement | null {
  if (!reason || !REASON_MESSAGES[reason]) {
    return null;
  }
  return (
    <div className="flex items-start gap-3 p-4 mb-8 rounded-2xl border border-amber-200 bg-amber-50">
      <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
      <p className="text-sm text-amber-900">{REASON_MESSAGES[reason]}</p>
    </div>
  );
}

interface UpgradeData {
  plans: PlanResponseDto[];
  currentPlanId: string | null;
  loading: boolean;
  busyPlanId: string | null;
  setBusyPlanId: (id: string | null) => void;
}

function useUpgradeData(): UpgradeData {
  const [plans, setPlans] = useState<PlanResponseDto[]>([]);
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);

  useEffect(() => {
    const loadPlans = api<PlanResponseDto[]>('/plans').then(setPlans);
    const loadSub = api<{ planId: string }>('/billing/subscription')
      .then((s) => {
        setCurrentPlanId(s.planId);
      })
      .catch(() => {
        setCurrentPlanId(null);
      });
    void Promise.all([loadPlans, loadSub])
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return { plans, currentPlanId, loading, busyPlanId, setBusyPlanId };
}

function useCheckout(setBusyPlanId: (id: string | null) => void): (planId: string) => void {
  return useCallback(
    (planId: string): void => {
      setBusyPlanId(planId);
      const successUrl = `${window.location.origin}/studio/abbonamento?upgraded=1`;
      const cancelUrl = window.location.href;
      api<{ url: string }>('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ planId, successUrl, cancelUrl }),
      })
        .then((res) => {
          window.location.href = res.url;
        })
        .catch(() => {
          setBusyPlanId(null);
        });
    },
    [setBusyPlanId],
  );
}

function pickRecommended(plans: PlanResponseDto[], currentPlanId: string | null): string | null {
  const candidates = plans.filter((p) => p.price > 0 && p.id !== currentPlanId);
  if (candidates.length === 0) {
    return null;
  }
  return candidates.reduce((min, p) => (p.price < min.price ? p : min)).id;
}

function UpgradePageContent(): ReactElement {
  const params = useSearchParams();
  const { plans, currentPlanId, loading, busyPlanId, setBusyPlanId } = useUpgradeData();
  const handleSelect = useCheckout(setBusyPlanId);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Upgrade Piano" description="Sblocca tutte le funzionalità di CivicoZero" />
      <ReasonBanner reason={params.get('reason')} />
      <PlanCards
        plans={plans}
        currentPlanId={currentPlanId}
        recommendedPlanId={pickRecommended(plans, currentPlanId)}
        busyPlanId={busyPlanId}
        onSelect={handleSelect}
      />
    </div>
  );
}

export default function UpgradePage(): ReactElement {
  return (
    <Suspense>
      <UpgradePageContent />
    </Suspense>
  );
}
