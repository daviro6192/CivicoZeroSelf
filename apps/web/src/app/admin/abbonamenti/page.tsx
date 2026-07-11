'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { CreditCard, Euro, AlertTriangle, Loader2 } from 'lucide-react';
import { StatCard } from '@/components/shared/stat-card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { api } from '@/lib/api-client';

import type { AdminSubscriptionDto, AdminPaymentDto } from '@civicozero/shared/dto/admin';
import { SubscriptionTable, PaymentTable } from './_components';
import { CouponsTab } from './_coupons';

interface SubRow {
  id: string;
  studioName: string;
  plan: string;
  status: string;
  renewalDate: string;
  amount: number;
}

interface PayRow {
  id: string;
  studioName: string;
  amount: number;
  date: string;
  status: string;
  invoiceId: string;
}

const subStatusColors: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  trialing: 'bg-amber-50 text-amber-700 border-amber-200',
  past_due: 'bg-red-50 text-red-700 border-red-200',
  canceled: 'bg-muted text-muted-foreground',
};

const subStatusLabels: Record<string, string> = {
  active: 'Attivo',
  trialing: 'In Prova',
  past_due: 'Scaduto',
  canceled: 'Cancellato',
};

const payStatusColors: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-blue-50 text-blue-700 border-blue-200',
};

const payStatusLabels: Record<string, string> = {
  paid: 'Completato',
  failed: 'Fallito',
  refunded: 'Rimborsato',
};

function toSubRow(s: AdminSubscriptionDto): SubRow {
  return {
    id: s.id,
    studioName: s.studioName,
    plan: s.planName,
    status: s.status,
    renewalDate: s.amount === 0 || s.status === 'canceled' ? '-' : s.currentPeriodEnd,
    amount: s.amount,
  };
}

function toPayRow(p: AdminPaymentDto): PayRow {
  return {
    id: p.id,
    studioName: p.studioName,
    amount: p.amount / 100,
    date: p.paidAt ?? p.createdAt,
    status: p.status,
    invoiceId: p.invoiceId ?? '-',
  };
}

export default function AbbonamentiPage(): ReactElement {
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [payments, setPayments] = useState<PayRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async (): Promise<void> => {
      try {
        const [s, p] = await Promise.all([
          api<AdminSubscriptionDto[]>('/admin/subscriptions'),
          api<AdminPaymentDto[]>('/admin/payments'),
        ]);
        setSubs(s.map(toSubRow));
        setPayments(p.map(toPayRow));
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const activeSubs = subs.filter((s) => s.status === 'active' || s.status === 'trialing').length;
  const mrr = subs.filter((s) => s.status === 'active').reduce((sum, s) => sum + s.amount, 0);
  const failedPayments = payments.filter((p) => p.status === 'failed').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard icon={CreditCard} label="Abbonamenti Attivi" value={activeSubs} />
        <StatCard icon={Euro} label="MRR" value={mrr.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })} />
        <StatCard icon={AlertTriangle} label="Pagamenti Falliti" value={failedPayments} />
      </div>

      <Tabs defaultValue="subscriptions">
        <TabsList>
          <TabsTrigger value="subscriptions">Abbonamenti</TabsTrigger>
          <TabsTrigger value="payments">Pagamenti</TabsTrigger>
          <TabsTrigger value="coupons">Codici sconto</TabsTrigger>
        </TabsList>

        <TabsContent value="subscriptions">
          <SubscriptionTable subscriptions={subs} statusColors={subStatusColors} statusLabels={subStatusLabels} />
        </TabsContent>

        <TabsContent value="payments">
          <PaymentTable payments={payments} statusColors={payStatusColors} statusLabels={payStatusLabels} />
        </TabsContent>

        <TabsContent value="coupons">
          <CouponsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
