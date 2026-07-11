'use client';

import { type ReactElement, useState } from 'react';
import { Crown, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { PlanCards as SharedPlanCards } from '@/components/shared/plan-cards';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import type { PlanResponseDto } from '@civicozero/shared/dto/plans';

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

function formatCurrentPlan(
  subscription: Subscription | null,
  plans: PlanResponseDto[],
): {
  name: string;
  price: string;
  status: string;
  renewDate: string;
} {
  const plan = plans.find((p) => p.name === subscription?.planName);
  return {
    name: subscription?.planName ?? 'Nessun piano',
    price: plan ? `EUR ${plan.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })} / mese` : 'Gratuito',
    status: subscription?.status === 'active' ? 'Attivo' : (subscription?.status ?? 'Free'),
    renewDate: subscription?.currentPeriodEnd
      ? new Date(subscription.currentPeriodEnd).toLocaleDateString('it-IT')
      : '',
  };
}

export function CurrentPlanCard({
  subscription,
  plans,
}: {
  subscription: Subscription | null;
  plans: PlanResponseDto[];
}): ReactElement {
  const info = formatCurrentPlan(subscription, plans);
  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h3 className="text-xl font-bold">{info.name}</h3>
              <Badge>{info.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {info.price}
              {info.renewDate ? ` \u2014 Prossimo rinnovo: ${info.renewDate}` : ''}
            </p>
          </div>
          <Crown className="h-10 w-10 text-primary" />
        </div>
      </CardContent>
    </Card>
  );
}

export function PlanCards({
  plans,
  currentPlanName,
  onAction,
}: {
  plans: PlanResponseDto[];
  currentPlanName?: string;
  onAction: () => void;
}): ReactElement {
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const currentPlan = plans.find((p) => p.name === currentPlanName);
  const currentPlanId = currentPlan?.id ?? null;
  const recommendedPlanId = pickRecommendedPlanId(plans, currentPlanId);

  function handleSelect(planId: string): void {
    const target = plans.find((p) => p.id === planId);
    if (!target) {
      return;
    }
    if (target.price === 0) {
      void cancelSubscription(setBusyPlanId, planId, onAction);
      return;
    }
    void startCheckout(setBusyPlanId, planId);
  }

  return (
    <SharedPlanCards
      plans={plans}
      currentPlanId={currentPlanId}
      recommendedPlanId={recommendedPlanId}
      busyPlanId={busyPlanId}
      onSelect={handleSelect}
    />
  );
}

function pickRecommendedPlanId(plans: PlanResponseDto[], currentPlanId: string | null): string | null {
  const candidates = plans.filter((p) => p.price > 0 && p.id !== currentPlanId);
  if (candidates.length === 0) {
    return null;
  }
  return candidates.reduce((min, p) => (p.price < min.price ? p : min)).id;
}

async function startCheckout(setBusy: (id: string | null) => void, planId: string): Promise<void> {
  setBusy(planId);
  try {
    const res = await api<{ url: string }>('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({
        planId,
        successUrl: `${window.location.origin}/studio/abbonamento?success=1`,
        cancelUrl: `${window.location.origin}/studio/abbonamento`,
      }),
    });
    window.location.href = res.url;
  } catch {
    setBusy(null);
  }
}

async function cancelSubscription(
  setBusy: (id: string | null) => void,
  planId: string,
  onAction: () => void,
): Promise<void> {
  setBusy(planId);
  try {
    await api('/billing/cancel', { method: 'POST' });
    toast.success('Abbonamento cancellato. Attivo fino a fine periodo.');
    onAction();
  } catch {
  } finally {
    setBusy(null);
  }
}

function fmtPaymentDate(p: Payment): string {
  return new Date(p.paidAt ?? p.createdAt).toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function fmtPaymentAmount(p: Payment): string {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: p.currency.toUpperCase(),
  }).format(p.amount / 100);
}

const STATUS_LABELS: Record<string, string> = {
  paid: 'Pagata',
  failed: 'Fallita',
  pending: 'In attesa',
  refunded: 'Rimborsata',
  canceled: 'Annullata',
};

const STATUS_VARIANTS: Record<string, 'success' | 'destructive' | 'warning' | 'secondary'> = {
  paid: 'success',
  failed: 'destructive',
  pending: 'warning',
  refunded: 'secondary',
  canceled: 'secondary',
};

function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

function statusVariant(status: string): 'success' | 'destructive' | 'warning' | 'secondary' {
  return STATUS_VARIANTS[status] ?? 'secondary';
}

async function openInvoice(paymentId: string): Promise<void> {
  try {
    const { url } = await api<{ url: string }>(`/billing/payments/${paymentId}/invoice-url`);
    window.open(url, '_blank', 'noopener,noreferrer');
  } catch {
    toast.error('Fattura non disponibile');
  }
}

function InvoiceDownloadButton({ payment }: { payment: Payment }): ReactElement {
  if (!payment.stripeInvoiceId) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => void openInvoice(payment.id)}
      aria-label="Scarica fattura"
      title="Scarica fattura"
      className="h-8 w-8 p-0"
    >
      <Download className="h-4 w-4" />
    </Button>
  );
}

const PAYMENT_COLUMNS: DataListColumn<Payment>[] = [
  {
    header: 'Data',
    cell: (p) => <span className="text-sm text-muted-foreground">{fmtPaymentDate(p)}</span>,
  },
  {
    header: 'Importo',
    headerClassName: 'text-right',
    className: 'text-right',
    cell: (p) => <span className="font-medium tabular-nums">{fmtPaymentAmount(p)}</span>,
  },
  {
    header: 'Stato',
    cell: (p) => <Badge variant={statusVariant(p.status)}>{statusLabel(p.status)}</Badge>,
  },
  {
    header: 'Fattura',
    headerClassName: 'text-right',
    className: 'text-right',
    cell: (p) => <InvoiceDownloadButton payment={p} />,
  },
];

export function BillingHistoryCard({ payments }: { payments: Payment[] }): ReactElement {
  if (payments.length === 0) {
    return <></>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Storico Fatturazione</CardTitle>
      </CardHeader>
      <CardContent>
        <DataList
          data={payments}
          columns={PAYMENT_COLUMNS}
          renderMobile={(p) => (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium tabular-nums">{fmtPaymentAmount(p)}</p>
                <p className="text-xs text-muted-foreground">{fmtPaymentDate(p)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={statusVariant(p.status)}>{statusLabel(p.status)}</Badge>
                <InvoiceDownloadButton payment={p} />
              </div>
            </div>
          )}
          rowKey={(p) => p.id}
        />
      </CardContent>
    </Card>
  );
}
