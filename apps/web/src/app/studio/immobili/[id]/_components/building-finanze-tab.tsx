'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Wallet, AlertTriangle, Receipt, Shield } from 'lucide-react';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api-client';

import { type BuildingData } from './building-tabs';
import { FinanzeSubTabs } from './building-finanze-subtabs';
import type { BalanceHistoryResponseDto } from '@civicozero/shared/dto/finance';

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
const fmtInt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);

const MONTH_LABELS_IT = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

interface ReserveFund {
  reserveFundActual: number;
}

interface Balance {
  balance: number;
  pendingRatesAmount?: number;
}

function useBuildingFinance(buildingId: string): {
  reserveFund: number;
  balance: number;
  pendingRatesAmount: number;
  balanceHistory: BalanceHistoryResponseDto | null;
  hasTransactions: boolean;
  loading: boolean;
} {
  const [reserveFund, setReserveFund] = useState(0);
  const [balance, setBalance] = useState(0);
  const [pendingRatesAmount, setPendingRatesAmount] = useState(0);
  const [balanceHistory, setBalanceHistory] = useState<BalanceHistoryResponseDto | null>(null);
  const [hasTransactions, setHasTransactions] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rfRes, bhRes, balRes] = await Promise.all([
        api<ReserveFund>(`/transactions/reserve-fund?buildingId=${buildingId}`).catch(() => null),
        api<BalanceHistoryResponseDto>(
          `/transactions/balance-history?buildingId=${buildingId}&months=12&years=2`,
        ).catch(() => null),
        api<Balance>(`/transactions/balance?buildingId=${buildingId}`).catch(() => null),
      ]);
      setReserveFund(rfRes?.reserveFundActual ?? 0);
      setBalanceHistory(bhRes);
      setBalance(balRes?.balance ?? 0);
      setPendingRatesAmount(balRes?.pendingRatesAmount ?? 0);
      const total = (bhRes?.breakdown ?? []).reduce((s, b) => s + b.income + b.expenses, 0);
      setHasTransactions(total > 0);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId]);
  useEffect(() => {
    void load();
  }, [load]);
  return { reserveFund, balance, pendingRatesAmount, balanceHistory, hasTransactions, loading };
}

function shortAmount(v: number): string {
  if (Math.abs(v) >= 1000) {
    return `${(v / 1000).toFixed(1)}k`;
  }
  return v.toFixed(0);
}

function BalanceChart({ data }: { data: { month: string; value: number }[] }): ReactElement {
  if (data.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm font-medium mb-4">Andamento Saldo</p>
          <p className="text-sm text-muted-foreground text-center py-12">Nessun dato storico disponibile</p>
        </CardContent>
      </Card>
    );
  }
  const values = data.map((e) => e.value);
  const maxValue = Math.max(...values);
  const minValue = Math.min(0, ...values);
  const range = maxValue - minValue || 1;
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-medium">Andamento Saldo</p>
          <span className="text-xs text-muted-foreground font-mono">{fmt(values[values.length - 1] ?? 0)}</span>
        </div>
        <div className="h-72 flex items-end gap-2 px-2 overflow-x-auto">
          {data.map((entry, idx) => {
            const heightPct = ((entry.value - minValue) / range) * 100;
            return (
              <div
                key={`${entry.month}-${String(idx)}`}
                className="flex-1 min-w-[28px] flex flex-col items-center justify-end h-full"
              >
                <span className="text-[10px] text-muted-foreground mb-1 font-mono">{shortAmount(entry.value)}</span>
                <div
                  className="w-full bg-primary/30 hover:bg-primary/50 rounded-t-md transition-colors"
                  style={{ height: `${String(heightPct)}%`, minHeight: '4px' }}
                  title={fmt(entry.value)}
                />
                <span className="text-[11px] text-muted-foreground mt-2">{entry.month}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export function FinanzeTab({ building }: { building: BuildingData }): ReactElement {
  const { reserveFund, balance, pendingRatesAmount, balanceHistory, hasTransactions } = useBuildingFinance(building.id);

  const chartData = hasTransactions
    ? (balanceHistory?.history ?? []).map((entry) => ({
        month: MONTH_LABELS_IT[entry.month - 1] ?? String(entry.month),
        value: entry.value,
      }))
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Wallet} label="Saldo Cassa" value={fmtInt(balance)} />
        <StatCard icon={AlertTriangle} label="Morosità Totale" value={fmtInt(building.delinquencyTotal)} />
        <StatCard icon={Receipt} label="Rate da Incassare" value={fmtInt(pendingRatesAmount)} />
        <StatCard icon={Shield} label="Fondo Riserva" value={fmtInt(reserveFund)} />
      </div>
      <BalanceChart data={chartData} />
      <FinanzeSubTabs buildingId={building.id} />
    </div>
  );
}
