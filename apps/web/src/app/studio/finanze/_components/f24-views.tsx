'use client';

import { type ReactElement } from 'react';
import { CheckCircle2, Download, FileText, Trash2, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import type { F24AlertsResponseDto, F24PendingMonthDto, F24ResponseDto } from '@civicozero/shared/dto/finance';

export function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('it-IT');
}

const MONTH_NAMES = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

export const F24_STATE_META: Record<
  string,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  to_download: { label: 'Da scaricare', variant: 'destructive' },
  downloaded: { label: 'Scaricato', variant: 'secondary' },
  paid: { label: 'Pagato', variant: 'default' },
};

export function F24StateBadge({ state }: { state: string }): ReactElement {
  const meta = F24_STATE_META[state] ?? { label: state, variant: 'outline' as const };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

// One pending month with per-supplier include/exclude toggles.
export function PendingMonthBlock({
  month,
  excluded,
  onToggleSupplier,
}: {
  month: F24PendingMonthDto;
  excluded: Set<string>;
  onToggleSupplier: (supplierId: string) => void;
}): ReactElement {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span>
          {MONTH_NAMES[month.month - 1]} {month.year}
        </span>
        <span className="tabular-nums">{fmtEUR(month.total)}</span>
      </div>
      <div className="divide-y">
        {month.items.map((item) => (
          <label key={item.debtId} className="flex items-center gap-2 py-1.5 text-sm">
            <Checkbox
              checked={!item.supplierId || !excluded.has(item.supplierId)}
              disabled={!item.supplierId}
              onCheckedChange={() => {
                if (item.supplierId) {
                  onToggleSupplier(item.supplierId);
                }
              }}
            />
            <span className="min-w-0 flex-1 truncate">
              {item.supplierName} · fattura {item.invoiceNumber}
              <span className="block text-xs text-muted-foreground">
                Pagata il {fmtDate(item.paymentDate)} · ritenuta {item.ritenutaType}% · tributo {item.codiceTributo}
              </span>
            </span>
            <span className="shrink-0 tabular-nums">{fmtEUR(item.amount)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export interface F24CardActions {
  onDownloadPdf: (f24: F24ResponseDto) => void;
  onDownloadTracciato: (f24: F24ResponseDto) => void;
  onMarkPaid: (f24: F24ResponseDto) => void;
  onDelete: (f24: F24ResponseDto) => void;
}

// Studio-wide overview: unpaid f24 already due or due soon, across buildings.
export function StudioAlertsCard({ alerts }: { alerts: F24AlertsResponseDto }): ReactElement | null {
  const rows = [...alerts.overdue, ...alerts.dueSoon];
  if (rows.length === 0) {
    return null;
  }
  return (
    <Card className={alerts.overdue.length > 0 ? 'border-destructive' : ''}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <TriangleAlert className={`h-4 w-4 ${alerts.overdue.length > 0 ? 'text-destructive' : ''}`} />
          F24 in scadenza nello studio
        </CardTitle>
      </CardHeader>
      <CardContent className="divide-y">
        {rows.map((f24) => {
          const overdue = alerts.overdue.some((item) => item.id === f24.id);
          return (
            <div key={f24.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="min-w-0 truncate">
                {f24.buildingName}
                <span className={`block text-xs ${overdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {overdue ? 'Scaduto il' : 'Scade il'} {fmtDate(f24.dueDate)}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <F24StateBadge state={f24.state} />
                <span className="tabular-nums">{fmtEUR(f24.totalAmount)}</span>
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function F24CardButtons({ f24, actions }: { f24: F24ResponseDto; actions: F24CardActions }): ReactElement {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {f24.pdfDocumentId && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            actions.onDownloadPdf(f24);
          }}
        >
          <Download className="mr-2 h-4 w-4" />
          PDF
        </Button>
      )}
      {f24.hasTracciato && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            actions.onDownloadTracciato(f24);
          }}
        >
          <Download className="mr-2 h-4 w-4" />
          Tracciato
        </Button>
      )}
      {f24.state !== 'paid' && (
        <Button
          size="sm"
          onClick={() => {
            actions.onMarkPaid(f24);
          }}
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Segna pagato
        </Button>
      )}
      {f24.state === 'to_download' && (
        <Button
          size="sm"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            actions.onDelete(f24);
          }}
          aria-label="Elimina"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

export function F24Card({ f24, actions }: { f24: F24ResponseDto; actions: F24CardActions }): ReactElement {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            F24 scadenza {fmtDate(f24.dueDate)}
          </span>
          <span className="flex items-center gap-2">
            <F24StateBadge state={f24.state} />
            <span className="tabular-nums">{fmtEUR(f24.totalAmount)}</span>
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="divide-y text-sm">
          {f24.lines.map((line, index) => (
            <div
              key={`${line.codiceTributo}-${String(index)}`}
              className="flex items-baseline justify-between gap-3 py-1"
            >
              <span>
                Tributo {line.codiceTributo} · rif. {String(line.referenceMonth).padStart(2, '0')}/{line.referenceYear}
              </span>
              <span className="tabular-nums">{fmtEUR(line.amount)}</span>
            </div>
          ))}
        </div>
        {f24.paidAt && <p className="text-xs text-muted-foreground">Pagato il {fmtDate(f24.paidAt)}</p>}
        <F24CardButtons f24={f24} actions={actions} />
      </CardContent>
    </Card>
  );
}
