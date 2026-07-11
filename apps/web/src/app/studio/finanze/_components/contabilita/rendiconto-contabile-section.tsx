'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, Scale, FileBarChart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ComboSelect } from '@/components/ui/combo-select';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import type { StatementResponseDto, StatementSectionDto } from '@civicozero/shared/dto/finance';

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

function SectionBlock({ title, section }: { title: string; section: StatementSectionDto }): ReactElement {
  return (
    <div>
      <p className="mb-1 text-sm font-semibold">{title}</p>
      <div className="divide-y">
        {section.lines.map((line) => (
          <div key={line.accountId} className="py-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                <span className="font-mono text-xs text-muted-foreground">{line.code}</span> {line.name}
              </span>
              <span className="shrink-0 tabular-nums">{fmt(line.amount)}</span>
            </div>
            {line.notaIntegrativa && (
              <p className="mt-0.5 text-xs italic text-muted-foreground">{line.notaIntegrativa}</p>
            )}
          </div>
        ))}
        {section.lines.length === 0 && <p className="py-1.5 text-xs text-muted-foreground">Nessuna voce</p>}
        <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm font-semibold">
          <span>Totale {title.toLowerCase()}</span>
          <span className="tabular-nums">{fmt(section.total)}</span>
        </div>
      </div>
    </div>
  );
}

function StatoPatrimonialeCard({ statement }: { statement: StatementResponseDto }): ReactElement {
  const sp = statement.statoPatrimoniale;
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <Scale className="h-4 w-4" />
          Stato patrimoniale
          <Badge variant={sp.balanced ? 'secondary' : 'destructive'}>
            {sp.balanced ? 'In quadratura' : 'Non quadrato'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <SectionBlock title="Attività" section={sp.assets} />
        <SectionBlock title="Passività" section={sp.liabilities} />
        <SectionBlock title="Patrimonio netto" section={sp.equity} />
        <div className="flex items-baseline justify-between gap-3 border-t pt-3 text-sm font-semibold">
          <span>Risultato non distribuito</span>
          <span className="tabular-nums">{fmt(sp.cumulativeResult)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function ContoEconomicoCard({ statement }: { statement: StatementResponseDto }): ReactElement {
  const ce = statement.contoEconomico;
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <FileBarChart className="h-4 w-4" />
          Conto economico {statement.fiscalYear}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <SectionBlock title="Ricavi" section={ce.income} />
        <SectionBlock title="Costi" section={ce.expenses} />
        <div className="flex items-baseline justify-between gap-3 border-t pt-3 text-sm font-semibold">
          <span>Risultato d&apos;esercizio</span>
          <span className={`tabular-nums ${ce.result < 0 ? 'text-destructive' : ''}`}>{fmt(ce.result)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

interface RendicontoContabileSectionProps {
  buildingId: string;
}

function StatementBody({
  loading,
  statement,
}: {
  loading: boolean;
  statement: StatementResponseDto | null;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!statement) {
    return (
      <EmptyState
        icon={FileBarChart}
        title="Rendiconto non disponibile"
        description="Configura il piano dei conti e registra le prime scritture per vedere il rendiconto."
      />
    );
  }
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <StatoPatrimonialeCard statement={statement} />
      <ContoEconomicoCard statement={statement} />
    </div>
  );
}

export function RendicontoContabileSection({ buildingId }: RendicontoContabileSectionProps): ReactElement {
  const [fiscalYear, setFiscalYear] = useState(String(new Date().getFullYear()));
  const [statement, setStatement] = useState<StatementResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!buildingId) {
      setStatement(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setStatement(
        await api<StatementResponseDto>(`/accounting/statements?buildingId=${buildingId}&fiscalYear=${fiscalYear}`),
      );
    } catch {
      setStatement(null);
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
      <StatementBody loading={loading} statement={statement} />
    </div>
  );
}
