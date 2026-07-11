'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FileEdit, Lock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api-client';
import type { BalanceSheetResponseDto } from '@civicozero/shared/dto/finance';

type BalanceSheetType = BalanceSheetResponseDto['type'];

interface BalanceSheetsList {
  data: BalanceSheetResponseDto[];
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

function typeLabel(t: BalanceSheetType): string {
  return t === 'preventivo' ? 'Preventivo' : 'Consuntivo';
}

export function useBalanceSheets(buildingId: string): {
  drafts: BalanceSheetResponseDto[];
  approved: BalanceSheetResponseDto[];
  reload: () => void;
} {
  const [drafts, setDrafts] = useState<BalanceSheetResponseDto[]>([]);
  const [approved, setApproved] = useState<BalanceSheetResponseDto[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await api<BalanceSheetsList>(`/balance-sheets?buildingId=${buildingId}&limit=200`);
      const items = res.data;
      setDrafts(items.filter((b) => !b.lockedAt));
      setApproved(items.filter((b) => b.lockedAt));
    } catch {}
  }, [buildingId]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    drafts,
    approved,
    reload: (): void => {
      void load();
    },
  };
}

function BalanceSheetItem({ b, highlight }: { b: BalanceSheetResponseDto; highlight?: boolean }): ReactElement {
  return (
    <Link
      href={`/studio/finanze?bsid=${b.id}`}
      className={cn(
        'flex items-center justify-between px-3 py-2 rounded-md border hover:bg-muted/40',
        highlight && 'bg-amber-50/40 border-amber-200',
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Badge variant={b.type === 'preventivo' ? 'secondary' : 'outline'} className="shrink-0">
          {typeLabel(b.type)}
        </Badge>
        <span className="text-sm font-medium">{b.year}</span>
        <span className="text-xs text-muted-foreground truncate">{fmt(b.total)}</span>
      </div>
      <span className="text-xs text-muted-foreground shrink-0">
        {b.lockedAt ? new Date(b.lockedAt).toLocaleDateString('it-IT') : '—'}
      </span>
    </Link>
  );
}

export function DraftsSection({ items }: { items: BalanceSheetResponseDto[] }): ReactElement | null {
  if (items.length === 0) {
    return null;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <FileEdit className="h-4 w-4 text-amber-600" />
          Bozze in lavorazione
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.map((b) => (
          <BalanceSheetItem key={b.id} b={b} highlight />
        ))}
      </CardContent>
    </Card>
  );
}

export function ApprovedSection({ items }: { items: BalanceSheetResponseDto[] }): ReactElement | null {
  if (items.length === 0) {
    return null;
  }
  const sorted = [...items].sort((a, b) => b.year - a.year || (a.type < b.type ? -1 : 1));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Lock className="h-4 w-4 text-emerald-600" />
          Bilanci approvati
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {sorted.map((b) => (
          <BalanceSheetItem key={b.id} b={b} />
        ))}
      </CardContent>
    </Card>
  );
}
