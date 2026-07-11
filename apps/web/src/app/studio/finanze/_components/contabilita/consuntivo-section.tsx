'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, PieChart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import type { ConsuntivoResponseDto, ConsuntivoGroupDto } from '@civicozero/shared/dto/finance';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

function yearOptions(): { value: string; label: string }[] {
  const current = new Date().getFullYear();
  const years: { value: string; label: string }[] = [];
  for (let y = current + 1; y >= current - 4; y--) {
    years.push({ value: String(y), label: String(y) });
  }
  return years;
}

function GroupBlock({ group }: { group: ConsuntivoGroupDto }): ReactElement {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span className="min-w-0 truncate">
          <span className="font-mono text-xs text-muted-foreground">{group.code}</span> {group.name}
        </span>
        <span className="shrink-0 tabular-nums">{fmt(group.total)}</span>
      </div>
      <div className="divide-y">
        {group.lines.map((line) => (
          <div key={line.accountId} className="flex items-baseline justify-between gap-3 py-1.5 pl-4 text-sm">
            <span className="min-w-0 truncate">
              <span className="font-mono text-xs text-muted-foreground">{line.code}</span> {line.name}
            </span>
            <span className="shrink-0 tabular-nums">{fmt(line.amount)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GroupsCard({
  title,
  groups,
  total,
}: {
  title: string;
  groups: ConsuntivoGroupDto[];
  total: number;
}): ReactElement {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {groups.map((group) => (
          <GroupBlock key={group.code} group={group} />
        ))}
        {groups.length === 0 && <p className="text-xs text-muted-foreground">Nessuna voce nell&apos;esercizio</p>}
        <div className="flex items-baseline justify-between gap-3 border-t pt-3 text-sm font-semibold">
          <span>Totale {title.toLowerCase()}</span>
          <span className="tabular-nums">{fmt(total)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function SummaryCard({ consuntivo }: { consuntivo: ConsuntivoResponseDto }): ReactElement {
  return (
    <Card>
      <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">Totale entrate</p>
          <p className="text-sm font-semibold tabular-nums">{fmt(consuntivo.totalIncome)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Totale uscite</p>
          <p className="text-sm font-semibold tabular-nums">{fmt(consuntivo.totalExpenses)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Risultato d&apos;esercizio</p>
          <p className={`text-sm font-semibold tabular-nums ${consuntivo.result < 0 ? 'text-destructive' : ''}`}>
            {fmt(consuntivo.result)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Ritenute maturate (v/Erario)</p>
          <p className="text-sm font-semibold tabular-nums">{fmt(consuntivo.totalWithholding)}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ConsuntivoBody({
  loading,
  consuntivo,
}: {
  loading: boolean;
  consuntivo: ConsuntivoResponseDto | null;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!consuntivo) {
    return (
      <EmptyState
        icon={PieChart}
        title="Consuntivo non disponibile"
        description="Registra le prime scritture in prima nota per vedere il consuntivo per mastri."
      />
    );
  }
  return (
    <div className="space-y-4">
      <SummaryCard consuntivo={consuntivo} />
      <div className="grid gap-4 xl:grid-cols-2">
        <GroupsCard title="Uscite" groups={consuntivo.expenseGroups} total={consuntivo.totalExpenses} />
        <GroupsCard title="Entrate" groups={consuntivo.incomeGroups} total={consuntivo.totalIncome} />
      </div>
    </div>
  );
}

export function ConsuntivoSection({ buildingId }: { buildingId: string }): ReactElement {
  const [fiscalYear, setFiscalYear] = useState(String(new Date().getFullYear()));
  const [consuntivo, setConsuntivo] = useState<ConsuntivoResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!buildingId) {
      setConsuntivo(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setConsuntivo(
        await api<ConsuntivoResponseDto>(
          `/accounting/statements/consuntivo?buildingId=${buildingId}&fiscalYear=${fiscalYear}`,
        ),
      );
    } catch {
      setConsuntivo(null);
    } finally {
      setLoading(false);
    }
  }, [buildingId, fiscalYear]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="max-w-[160px]">
        <ComboSelect label="Esercizio" value={fiscalYear} onChange={setFiscalYear} options={yearOptions()} />
      </div>
      <ConsuntivoBody loading={loading} consuntivo={consuntivo} />
    </div>
  );
}
