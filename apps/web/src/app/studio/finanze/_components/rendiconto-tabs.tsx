'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { Loader2, Pencil } from 'lucide-react';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { AnnualReportResponseDto, ExpenseDistributionDto } from '@civicozero/shared/dto/finance';

const fmt = (a: number): string =>
  new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(a);

const differenceClass = (d: number): string => (d > 0 ? 'text-red-600' : 'text-emerald-600');

interface CategoryRow {
  category: string;
  amount: number;
}

const CATEGORY_COLUMNS: DataListColumn<CategoryRow>[] = [
  { header: 'Categoria', cell: (c) => c.category },
  {
    header: 'Importo',
    cell: (c) => <span className="font-mono">{fmt(c.amount)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

export function CategoriesTab({ report }: { report: AnnualReportResponseDto }): ReactElement {
  const categories = report.expensesByCategory ?? [];
  if (categories.length === 0) {
    return <p className="text-sm text-muted-foreground py-8 text-center">Nessuna categoria di spesa</p>;
  }
  return (
    <div className="space-y-3">
      <DataList
        data={categories}
        columns={CATEGORY_COLUMNS}
        renderMobile={(c) => (
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm">{c.category}</span>
            <span className="text-sm font-mono">{fmt(c.amount)}</span>
          </div>
        )}
        rowKey={(c) => c.category}
      />
      <div className="flex items-center justify-between gap-2 pt-3 border-t font-semibold">
        <span>Totale</span>
        <span className="font-mono">{fmt(report.totalExpenses)}</span>
      </div>
    </div>
  );
}

interface BudgetLine {
  category: string;
  budgeted: number;
  actual: number;
  difference: number;
}

const BUDGET_COLUMNS: DataListColumn<BudgetLine>[] = [
  { header: 'Categoria', cell: (l) => l.category },
  {
    header: 'Preventivo',
    cell: (l) => <span className="font-mono">{fmt(l.budgeted)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Consuntivo',
    cell: (l) => <span className="font-mono">{fmt(l.actual)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Differenza',
    cell: (l) => (
      <span className={`font-mono ${differenceClass(l.difference)}`}>
        {l.difference >= 0 ? '+' : ''}
        {fmt(l.difference)}
      </span>
    ),
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

export function BudgetCompareTab({ report }: { report: AnnualReportResponseDto }): ReactElement {
  const comparison = report.budgetComparison;
  if (!comparison) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">Nessun preventivo registrato per questo anno</p>
    );
  }
  return (
    <div className="space-y-3">
      <DataList
        data={comparison.lines}
        columns={BUDGET_COLUMNS}
        renderMobile={(l) => (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{l.category}</span>
              <span className={`text-sm font-mono ${differenceClass(l.difference)}`}>
                {l.difference >= 0 ? '+' : ''}
                {fmt(l.difference)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Preventivo: {fmt(l.budgeted)}</span>
              <span>Consuntivo: {fmt(l.actual)}</span>
            </div>
          </div>
        )}
        rowKey={(l) => l.category}
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-3 border-t font-semibold text-sm">
        <span>Totale</span>
        <span className="font-mono md:text-right">{fmt(comparison.totalBudgeted)}</span>
        <span className="font-mono md:text-right">{fmt(comparison.totalActual)}</span>
        <span className={`font-mono md:text-right ${differenceClass(comparison.totalDifference)}`}>
          {comparison.totalDifference >= 0 ? '+' : ''}
          {fmt(comparison.totalDifference)}
        </span>
      </div>
    </div>
  );
}

const DISTRIBUTION_COLUMNS: DataListColumn<ExpenseDistributionDto>[] = [
  { header: 'Condomino', cell: (r) => r.condominoName },
  {
    header: 'Millesimi',
    cell: (r) => <span className="font-mono">{r.millesimi}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Quota dovuta',
    cell: (r) => <span className="font-mono">{fmt(r.totalDue)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Pagato',
    cell: (r) => <span className="font-mono text-emerald-600">{fmt(r.totalPaid)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Residuo',
    cell: (r) => <span className={`font-mono ${r.totalUnpaid > 0 ? 'text-red-600' : ''}`}>{fmt(r.totalUnpaid)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

export function DistributionTab({ rows }: { rows: ExpenseDistributionDto[] }): ReactElement {
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        Nessuna distribuzione disponibile (millesimi o spese mancanti)
      </p>
    );
  }
  return (
    <DataList
      data={rows}
      columns={DISTRIBUTION_COLUMNS}
      renderMobile={(r) => (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium truncate">{r.condominoName}</span>
            <span className="text-xs text-muted-foreground font-mono">{r.millesimi} mill.</span>
          </div>
          <div className="grid grid-cols-3 gap-1 text-xs">
            <span>
              Dovuto: <span className="font-mono">{fmt(r.totalDue)}</span>
            </span>
            <span className="text-emerald-600">
              Pagato: <span className="font-mono">{fmt(r.totalPaid)}</span>
            </span>
            <span className={r.totalUnpaid > 0 ? 'text-red-600' : ''}>
              Residuo: <span className="font-mono">{fmt(r.totalUnpaid)}</span>
            </span>
          </div>
        </div>
      )}
      rowKey={(r) => r.condominoId}
    />
  );
}

export function NotesTab({
  report,
  onSave,
}: {
  report: AnnualReportResponseDto;
  onSave: (notes: string) => Promise<void>;
}): ReactElement {
  const [draft, setDraft] = useState(report.explanatoryNotes ?? '');
  const [saving, setSaving] = useState(false);
  const isDraft = report.status === 'draft';

  useEffect(() => {
    setDraft(report.explanatoryNotes ?? '');
  }, [report.explanatoryNotes]);

  if (!isDraft) {
    return (
      <div className="prose prose-sm max-w-none whitespace-pre-wrap">
        {report.explanatoryNotes ?? <span className="text-muted-foreground">Nessuna nota</span>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Textarea
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
        }}
        rows={10}
        placeholder="Nota sintetica esplicativa (art. 1130-bis)"
      />
      <Button
        onClick={() => {
          setSaving(true);
          void onSave(draft).finally(() => {
            setSaving(false);
          });
        }}
        disabled={saving || draft === (report.explanatoryNotes ?? '')}
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Pencil className="h-4 w-4 mr-2" />}
        Salva note
      </Button>
    </div>
  );
}
