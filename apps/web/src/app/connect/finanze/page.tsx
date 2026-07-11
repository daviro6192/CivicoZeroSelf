'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Wallet, ArrowUpRight, ArrowDownRight, Clock, CheckCircle2, ChevronRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/utils';

import type { RateResponseDto, TransactionResponseDto } from '@civicozero/shared/dto/finance';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount);
}

function formatCurrencyInt(amount: number): string {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(amount);
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  paid: { label: 'Pagata', className: 'bg-green-100 text-green-700' },
  unpaid: { label: 'Non pagata', className: 'bg-red-100 text-red-700' },
  due_soon: { label: 'In scadenza', className: 'bg-amber-100 text-amber-700' },
};

function SummaryCards({ due, paid, pending }: { due: number; paid: number; pending: number }): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <Wallet className="h-5 w-5 text-primary-400" />
            </div>
            <p className="text-sm text-gray-500">Totale Dovuto</p>
          </div>
          <p className="text-2xl font-bold font-mono text-gray-800">{formatCurrencyInt(due)}</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-xl bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            </div>
            <p className="text-sm text-gray-500">Totale Pagato</p>
          </div>
          <p className="text-2xl font-bold font-mono text-green-600">{formatCurrencyInt(paid)}</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center">
              <Clock className="h-5 w-5 text-amber-500" />
            </div>
            <p className="text-sm text-gray-500">Da Pagare</p>
          </div>
          <p className="text-2xl font-bold font-mono text-amber-600">{formatCurrencyInt(pending)}</p>
        </CardContent>
      </Card>
    </div>
  );
}

function RateRow({ rate }: { rate: RateResponseDto }): ReactElement {
  const status = STATUS_CONFIG[rate.status] ?? STATUS_CONFIG['unpaid'];
  return (
    <div className="p-4 rounded-xl bg-gray-50 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-gray-800">
          {rate.quarter} {rate.year} - {rate.unitNumber}
        </p>
        <Badge className={cn(status?.className, 'shrink-0 whitespace-nowrap')}>{status?.label}</Badge>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-gray-500">Scadenza: {new Date(rate.dueDate).toLocaleDateString('it-IT')}</p>
        <p className="text-sm font-bold font-mono text-gray-800">{formatCurrency(rate.amount)}</p>
      </div>
    </div>
  );
}

function RatesCard({ items }: { items: RateResponseDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Le Mie Rate</CardTitle>
        <Link
          href="/connect/finanze/rate"
          className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
        >
          Vedi tutte
          <ChevronRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={Wallet} title="Nessuna rata trovata" />
        ) : (
          <div className="space-y-3">
            {items.slice(0, 4).map((r) => (
              <RateRow key={r.id} rate={r} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TransactionRow({ t }: { t: TransactionResponseDto }): ReactElement {
  const isIncome = t.type === 'entrata';
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
      <div className="flex items-center gap-3">
        <div
          className={`h-8 w-8 rounded-lg flex items-center justify-center ${isIncome ? 'bg-green-100' : 'bg-red-100'}`}
        >
          {isIncome ? (
            <ArrowUpRight className="h-4 w-4 text-green-500" />
          ) : (
            <ArrowDownRight className="h-4 w-4 text-red-500" />
          )}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-700">{t.description}</p>
          <p className="text-xs text-gray-400">{new Date(t.date).toLocaleDateString('it-IT')}</p>
        </div>
      </div>
      <p className={`text-sm font-bold font-mono ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
        {isIncome ? '+' : ''}
        {formatCurrency(t.amount)}
      </p>
    </div>
  );
}

function TransactionsCard({ items }: { items: TransactionResponseDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Ultimi Movimenti</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-6">Nessun movimento</p>
        ) : (
          <div className="space-y-3">
            {items.map((t) => (
              <TransactionRow key={t.id} t={t} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ConnectFinanzePage(): ReactElement {
  const [myRates, setMyRates] = useState<RateResponseDto[]>([]);
  const [myTransactions, setMyTransactions] = useState<TransactionResponseDto[]>([]);

  const load = useCallback(async () => {
    try {
      const [r, t] = await Promise.all([
        api<PaginatedResponse<RateResponseDto>>('/rates?limit=100'),
        api<PaginatedResponse<TransactionResponseDto>>('/transactions?limit=100'),
      ]);
      setMyRates(r.data);
      setMyTransactions(t.data);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totalDue = myRates.reduce((sum, r) => sum + r.amount, 0);
  const totalPaid = myRates.reduce((sum, r) => sum + r.paidAmount, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Le Mie Finanze" description="Riepilogo rate e movimenti" />
      <SummaryCards due={totalDue} paid={totalPaid} pending={totalDue - totalPaid} />
      <RatesCard items={myRates} />
      <TransactionsCard items={myTransactions} />
    </div>
  );
}
