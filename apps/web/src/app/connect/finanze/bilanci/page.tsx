'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { FileText } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { AiDisclaimer } from '@/components/shared/ai-disclaimer';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';

import type { PaginatedResponseDto } from '@civicozero/shared/dto/pagination';

interface BalanceLine {
  id: string;
  category: string;
  amount: number;
}

interface BalanceSheet {
  year: number;
  lines: BalanceLine[];
  aiSummary?: string;
  aiSummaryGeneratedAt?: string;
}

function AiSummarySection({ summary, generatedAt }: { summary: string; generatedAt?: string }): ReactElement {
  const dateLabel = generatedAt ? new Date(generatedAt).toLocaleString('it-IT') : null;
  return (
    <div className="space-y-3">
      <AiDisclaimer />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sintesi del bilancio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <pre className="text-sm whitespace-pre-wrap font-sans text-foreground">{summary}</pre>
          {dateLabel ? <p className="text-xs text-muted-foreground">Generata il {dateLabel}</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}

function fmtAmount(n: number): string {
  return `€ ${n.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`;
}

interface LineWithPct extends BalanceLine {
  pct: number;
}

function PercentBar({ pct }: { pct: number }): ReactElement {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2.5 bg-muted rounded-full max-w-[120px]">
        <div className="h-2.5 bg-primary rounded-full" style={{ width: `${String(pct)}%` }} />
      </div>
      <span className="text-sm font-medium">{pct}%</span>
    </div>
  );
}

const EXPENSE_COLUMNS: DataListColumn<LineWithPct>[] = [
  { header: 'Categoria', cell: (l) => <span className="font-medium">{l.category}</span> },
  { header: 'Importo', cell: (l) => <span className="font-mono">{fmtAmount(l.amount)}</span> },
  { header: 'Percentuale', cell: (l) => <PercentBar pct={l.pct} /> },
];

function ExpenseTable({ lines, total }: { lines: BalanceLine[]; total: number }): ReactElement {
  const rows: LineWithPct[] = lines.map((l) => ({
    ...l,
    pct: total > 0 ? Math.round((l.amount / total) * 100) : 0,
  }));
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold mb-4">Riepilogo Spese</h2>
      <DataList
        data={rows}
        columns={EXPENSE_COLUMNS}
        renderMobile={(l) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{l.category}</span>
              <span className="text-sm font-mono">{fmtAmount(l.amount)}</span>
            </div>
            <PercentBar pct={l.pct} />
          </div>
        )}
        rowKey={(l) => l.id}
      />
      <div className="flex items-center justify-between pt-3 border-t font-bold">
        <span>Totale</span>
        <span className="font-mono">{fmtAmount(total)}</span>
      </div>
    </div>
  );
}

export default function BilanciPage(): ReactElement {
  const [sheets, setSheets] = useState<BalanceSheet[]>([]);
  const [year, setYear] = useState('2025');

  const load = useCallback(async () => {
    try {
      const res = await api<PaginatedResponseDto<BalanceSheet>>('/balance-sheets/condomino?type=consuntivo');
      setSheets(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const current = sheets.find((s) => s.year === parseInt(year));
  const lines = current?.lines ?? [];
  const total = lines.reduce((sum, l) => sum + l.amount, 0);
  const yearOptions = sheets.map((s) => ({ value: String(s.year), label: `Consuntivo ${String(s.year)}` }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Bilanci"
        description="Bilancio consuntivo del tuo condominio"
        actions={
          yearOptions.length > 0 ? (
            <ComboSelect
              value={year}
              onChange={setYear}
              options={yearOptions}
              placeholder="Anno"
              className="w-[200px]"
            />
          ) : undefined
        }
      />
      {!current ? (
        <EmptyState icon={FileText} title="Nessun bilancio" description="Non sono presenti bilanci consuntivi." />
      ) : (
        <>
          {current.aiSummary ? (
            <AiSummarySection summary={current.aiSummary} generatedAt={current.aiSummaryGeneratedAt} />
          ) : null}
          <ExpenseTable lines={lines} total={total} />
        </>
      )}
    </div>
  );
}
