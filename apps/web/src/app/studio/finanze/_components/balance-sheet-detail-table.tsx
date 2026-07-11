'use client';

import { type ReactElement } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { SelectedBalanceSheet } from '@/hooks/use-selected-balance-sheet';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

export function BalanceSheetDetailTable({ sheet }: { sheet: SelectedBalanceSheet }): ReactElement {
  const typeLabel = sheet.type === 'preventivo' ? 'Preventivo' : 'Consuntivo';
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base flex items-center gap-2">
          <Badge variant={sheet.type === 'preventivo' ? 'secondary' : 'outline'}>{typeLabel}</Badge>
          <span>{sheet.year}</span>
        </CardTitle>
        <span className="text-sm font-semibold">Totale: {fmt(sheet.total)}</span>
      </CardHeader>
      <CardContent>
        {sheet.lines.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Nessuna voce nel bilancio.</p>
        ) : (
          <div className="divide-y">
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground pb-2">
              <span className="col-span-5">Voce</span>
              <span className="col-span-5">Note</span>
              <span className="col-span-2 text-right">Importo</span>
            </div>
            {sheet.lines.map((l, idx) => (
              <div key={String(idx)} className="grid grid-cols-12 gap-2 py-2 text-sm">
                <span className="col-span-5 font-medium truncate">{l.category}</span>
                <span className="col-span-5 text-muted-foreground truncate">{l.notes ?? '—'}</span>
                <span className="col-span-2 text-right font-mono">{fmt(l.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
