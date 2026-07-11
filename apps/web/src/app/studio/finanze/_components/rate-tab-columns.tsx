'use client';

import { type ReactElement } from 'react';
import { BadgeEuro } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type DataListColumn } from '@/components/shared/data-list';
import { StatusBadge } from '@/components/shared/status-badge';

export interface RateItem {
  id: string;
  titolariNames: string;
  unitNumber: string;
  millesimi: number;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: string;
}

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);

function getRateStatus(status: string): string {
  if (status === 'paid') {
    return 'pagata';
  }
  if (status === 'due_soon') {
    return 'in_scadenza';
  }
  return 'non_pagata';
}

export function PayButton({ rate, onPay }: { rate: RateItem; onPay: (r: RateItem) => void }): ReactElement | null {
  if (rate.status === 'paid') {
    return null;
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        onPay(rate);
      }}
    >
      <BadgeEuro className="h-4 w-4 mr-1" />
      Registra
    </Button>
  );
}

export function buildRateColumns(onPay: (r: RateItem) => void): DataListColumn<RateItem>[] {
  return [
    { header: 'Condomino', cell: (r) => r.titolariNames },
    { header: 'Unità', cell: (r) => r.unitNumber },
    {
      header: 'Millesimi',
      cell: (r) => <span className="font-mono">{r.millesimi}</span>,
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'Importo',
      cell: (r) => <span className="font-mono">{fmt(r.amount)}</span>,
      className: 'text-right',
      headerClassName: 'text-right',
    },
    { header: 'Scadenza', cell: (r) => new Date(r.dueDate).toLocaleDateString('it-IT') },
    { header: 'Stato', cell: (r) => <StatusBadge status={getRateStatus(r.status)} /> },
    {
      header: '',
      cell: (r) => <PayButton rate={r} onPay={onPay} />,
      className: 'text-right',
      headerClassName: 'text-right',
    },
  ];
}

export function renderRateMobile(r: RateItem, onPay: (r: RateItem) => void): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate">{r.titolariNames}</p>
          <p className="text-xs text-muted-foreground">Unità {r.unitNumber}</p>
        </div>
        <StatusBadge status={getRateStatus(r.status)} />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Scadenza: {new Date(r.dueDate).toLocaleDateString('it-IT')}</span>
        <span className="font-mono font-semibold">{fmt(r.amount)}</span>
      </div>
      {r.status !== 'paid' && (
        <div className="mt-2 flex justify-end">
          <PayButton rate={r} onPay={onPay} />
        </div>
      )}
    </>
  );
}
