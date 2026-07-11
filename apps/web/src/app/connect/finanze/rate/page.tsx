'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Clock, Download } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { api } from '@/lib/api-client';

import type { RateResponseDto } from '@civicozero/shared/dto/finance';
import { cn } from '@/lib/utils';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

const quarterLabels: Record<string, string> = {
  Q1: 'Gen - Mar',
  Q2: 'Apr - Giu',
  Q3: 'Lug - Set',
  Q4: 'Ott - Dic',
};

const statusGradients: Record<string, string> = {
  paid: 'from-green-50 to-emerald-50 border-green-100',
  unpaid: 'from-red-50 to-rose-50 border-red-100',
  due_soon: 'from-amber-50 to-amber-100 border-amber-200',
};

export default function RatePage(): ReactElement {
  const [year, setYear] = useState('2026');
  const [allRates, setAllRates] = useState<RateResponseDto[]>([]);
  const years = ['2026', '2025'];

  const load = useCallback(async () => {
    try {
      const res = await api<PaginatedResponse<RateResponseDto>>('/rates?limit=100');
      setAllRates(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const myRates = allRates.filter((r) => r.year === parseInt(year));

  const totalYear = myRates.reduce((sum, r) => sum + r.amount, 0);
  const totalPaid = myRates.filter((r) => r.status === 'paid').reduce((sum, r) => sum + r.amount, 0);
  const totalDue = totalYear - totalPaid;
  const paidCount = myRates.filter((r) => r.status === 'paid').length;
  const totalCount = myRates.length;

  const fmt = (val: number): string => val.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });

  const paidPercentage = totalYear > 0 ? Math.round((totalPaid / totalYear) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Le Mie Rate</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Riepilogo dei pagamenti condominiali</p>
      </div>
      <YearSelector years={years} year={year} setYear={setYear} />
      <SummaryRing
        totalYear={totalYear}
        totalPaid={totalPaid}
        totalDue={totalDue}
        paidCount={paidCount}
        totalCount={totalCount}
        paidPercentage={paidPercentage}
        fmt={fmt}
      />
      <RatesList myRates={myRates} year={year} fmt={fmt} />
    </div>
  );
}

function YearSelector({
  years,
  year,
  setYear,
}: {
  years: string[];
  year: string;
  setYear: (y: string) => void;
}): ReactElement {
  return (
    <div className="flex gap-2">
      {years.map((y) => (
        <button
          key={y}
          onClick={() => {
            setYear(y);
          }}
          className={cn(
            'px-5 py-2 rounded-full text-sm font-semibold transition-all',
            year === y ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-card text-muted-foreground border',
          )}
        >
          {y}
        </button>
      ))}
    </div>
  );
}

function SummaryRing({
  totalYear,
  totalPaid,
  totalDue,
  paidCount,
  totalCount,
  paidPercentage,
  fmt,
}: {
  totalYear: number;
  totalPaid: number;
  totalDue: number;
  paidCount: number;
  totalCount: number;
  paidPercentage: number;
  fmt: (v: number) => string;
}): ReactElement {
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (circumference * paidPercentage) / 100;
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-6">
          <div className="relative shrink-0">
            <svg width="100" height="100" className="-rotate-90">
              <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#4ade80"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-bold">{paidPercentage}%</span>
            </div>
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Totale anno</span>
              <span className="text-sm font-semibold font-mono">{fmt(totalYear)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-green-600 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-green-400" /> Pagato
              </span>
              <span className="text-sm font-semibold text-green-700 font-mono">{fmt(totalPaid)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-muted-foreground/30" /> Da pagare
              </span>
              <span className="text-sm font-semibold font-mono">{fmt(totalDue)}</span>
            </div>
            <p className="text-xs text-muted-foreground pt-1">
              {paidCount}/{totalCount} rate pagate
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RatesList({
  myRates,
  year,
  fmt,
}: {
  myRates: RateResponseDto[];
  year: string;
  fmt: (v: number) => string;
}): ReactElement {
  if (myRates.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
        <p className="text-muted-foreground font-medium">Nessuna rata per il {year}</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {myRates.map((rate) => {
        const gradient = statusGradients[rate.status] ?? 'from-gray-50 to-gray-50 border-gray-100';
        return (
          <div key={rate.id} className={cn('rounded-2xl border p-4 bg-gradient-to-r transition-all', gradient)}>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-base font-semibold">{rate.quarter}</span>
                <span className="text-xs text-muted-foreground ml-2">{quarterLabels[rate.quarter]}</span>
              </div>
              <p className="text-2xl font-mono font-bold">{fmt(rate.amount)}</p>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-black/5">
              <div className="flex items-center gap-2">
                <StatusBadge status={rate.status} />
                <span className="text-xs text-muted-foreground">
                  Scade il {new Date(rate.dueDate).toLocaleDateString('it-IT')}
                </span>
              </div>
              {rate.status === 'paid' && (
                <button className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground transition-colors">
                  <Download className="h-3.5 w-3.5" />
                  Ricevuta
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
