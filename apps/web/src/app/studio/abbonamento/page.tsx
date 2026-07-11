'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';

import type { PlanResponseDto } from '@civicozero/shared/dto/plans';
import { CurrentPlanCard, PlanCards, BillingHistoryCard } from './_components';

interface Subscription {
  planName: string;
  status: string;
  currentPeriodEnd: string;
  cancelAt?: string;
  inGracePeriod: boolean;
}

interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paidAt?: string;
  stripeInvoiceId?: string;
  createdAt: string;
}

interface BillingState {
  plans: PlanResponseDto[];
  subscription: Subscription | null;
  payments: Payment[];
  loading: boolean;
}

function useBillingData(): BillingState & { reload: () => void } {
  const [state, setState] = useState<BillingState>({ plans: [], subscription: null, payments: [], loading: true });

  const load = useCallback((): void => {
    void Promise.all([
      api<PlanResponseDto[]>('/plans'),
      api<Subscription>('/billing/subscription').catch(() => null),
      api<{ data: Payment[] }>('/billing/payments?limit=10').catch(() => ({ data: [] as Payment[] })),
    ])
      .then(([plans, subscription, paymentsRes]) => {
        setState({ plans, subscription, payments: paymentsRes.data, loading: false });
      })
      .catch(() => {
        setState((prev) => ({ ...prev, loading: false }));
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

export default function BillingPage(): ReactElement {
  const { plans, subscription, payments, loading, reload } = useBillingData();

  if (loading) {
    return (
      <div>
        <PageHeader title="Abbonamento" description="Gestisci il tuo piano e i pagamenti" />
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Abbonamento" description="Gestisci il tuo piano e i pagamenti" />
      <CurrentPlanCard subscription={subscription} plans={plans} />
      <PlanCards plans={plans} currentPlanName={subscription?.planName} onAction={reload} />
      <BillingHistoryCard payments={payments} />
    </div>
  );
}
