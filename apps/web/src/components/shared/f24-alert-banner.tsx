'use client';

import { type ReactElement, useEffect, useState } from 'react';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { useAuth } from '@/context/auth-context';
import type { F24AlertsResponseDto } from '@civicozero/shared/dto/finance';

function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

// Blocking alert: unpaid F24 already past the due date anywhere in the studio.
export function F24AlertBanner(): ReactElement | null {
  const auth = useAuth();
  const [alerts, setAlerts] = useState<F24AlertsResponseDto | null>(null);
  const role = auth.user?.role;

  useEffect(() => {
    if (role !== 'admin' && role !== 'staff') {
      return;
    }
    api<F24AlertsResponseDto>('/f24/alerts', { silent: true })
      .then(setAlerts)
      .catch(() => {});
  }, [role]);

  if (!alerts || alerts.overdue.length === 0) {
    return null;
  }
  const total = alerts.overdue.reduce((sum, f24) => sum + f24.totalAmount, 0);
  const count = alerts.overdue.length;
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-destructive/15">
          <TriangleAlert className="h-4 w-4 text-destructive" />
        </span>
        <div>
          <p className="text-sm font-semibold text-destructive">
            {count === 1 ? 'F24 scaduto da pagare' : `${String(count)} F24 scaduti da pagare`}
          </p>
          <p className="text-sm text-muted-foreground">
            {count === 1
              ? `Un F24 oltre la scadenza non risulta pagato, per un totale di ${fmtEUR(total)}.`
              : `Alcuni F24 oltre la scadenza non risultano pagati, per un totale di ${fmtEUR(total)}.`}
          </p>
        </div>
      </div>
      <Button asChild size="sm" variant="destructive" className="shrink-0 self-start sm:self-center">
        <Link href="/studio/finanze?tab=f24">Vai agli F24</Link>
      </Button>
    </div>
  );
}
