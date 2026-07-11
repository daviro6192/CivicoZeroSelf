'use client';

import { type ReactElement } from 'react';
import { Check, Trash2, UserPlus, Unlock, Percent } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { type DataListColumn } from '@/components/shared/data-list';
import type { InvoiceResponseDto } from '@civicozero/shared/dto/invoices';

const STATUS_LABELS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  unpaid: { label: 'Non pagata', variant: 'outline' },
  paid: { label: 'Pagata', variant: 'default' },
  overdue: { label: 'Scaduta', variant: 'destructive' },
  cancelled: { label: 'Annullata', variant: 'secondary' },
};

const STATE_LABELS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  suspended: { label: 'Sospesa', variant: 'destructive' },
  duplicate: { label: 'Duplicato', variant: 'secondary' },
};

function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

export function StatusBadge({ status }: { status: string }): ReactElement {
  const s = STATUS_LABELS[status] ?? { label: status, variant: 'outline' as const };
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function InvoiceBadges({ invoice }: { invoice: InvoiceResponseDto }): ReactElement {
  const state = STATE_LABELS[invoice.state];
  return (
    <div className="flex flex-wrap items-center justify-start gap-1">
      <StatusBadge status={invoice.status} />
      {state && <Badge variant={state.variant}>{state.label}</Badge>}
      {Boolean(invoice.ritenutaType) && <Badge variant="outline">Rit. {invoice.ritenutaType}%</Badge>}
    </div>
  );
}

export interface InvoiceActions {
  onPay: (i: InvoiceResponseDto) => void;
  onAssign: (i: InvoiceResponseDto) => void;
  onUnlock: (i: InvoiceResponseDto) => void;
  onRitenuta: (i: InvoiceResponseDto) => void;
  onDelete: (id: string) => void;
}

export function ActionsCell({
  invoice,
  actions,
}: {
  invoice: InvoiceResponseDto;
  actions: InvoiceActions;
}): ReactElement {
  return (
    <div className="flex items-center gap-1.5 justify-end">
      {invoice.state === 'suspended' && (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            actions.onAssign(invoice);
          }}
        >
          <UserPlus className="h-3.5 w-3.5 mr-1" />
          Censisci
        </Button>
      )}
      {invoice.state === 'duplicate' && (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            actions.onUnlock(invoice);
          }}
        >
          <Unlock className="h-3.5 w-3.5 mr-1" />
          Sblocca
        </Button>
      )}
      {invoice.status === 'unpaid' && invoice.state === 'acquired' && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              actions.onRitenuta(invoice);
            }}
            aria-label="Ritenuta"
          >
            <Percent className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              actions.onPay(invoice);
            }}
          >
            <Check className="h-3.5 w-3.5 mr-1" />
            Pagata
          </Button>
        </>
      )}
      {!invoice.paidTransactionId && (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            actions.onDelete(invoice.id);
          }}
          className="text-destructive hover:text-destructive"
          aria-label="Elimina"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}

export function buildColumns(actions: InvoiceActions): DataListColumn<InvoiceResponseDto>[] {
  return [
    { header: 'Numero', cell: (i) => <span className="font-mono">{i.number}</span> },
    { header: 'Data', cell: (i) => new Date(i.issueDate).toLocaleDateString('it-IT') },
    { header: 'Scadenza', cell: (i) => (i.dueDate ? new Date(i.dueDate).toLocaleDateString('it-IT') : '-') },
    { header: 'Fornitore', cell: (i) => i.supplierName },
    { header: 'Importo', cell: (i) => <span className="font-mono">{fmtEUR(i.amount)}</span>, className: 'text-right' },
    { header: 'Stato', cell: (i) => <InvoiceBadges invoice={i} /> },
    {
      header: 'Azioni',
      cell: (i) => <ActionsCell invoice={i} actions={actions} />,
      className: 'text-right',
    },
  ];
}

export function renderMobile(i: InvoiceResponseDto, actions: InvoiceActions): ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium font-mono text-sm">{i.number}</p>
          <p className="text-xs text-muted-foreground">{i.supplierName}</p>
        </div>
        <InvoiceBadges invoice={i} />
      </div>
      <p className="text-sm font-mono">{fmtEUR(i.amount)}</p>
      <p className="text-xs text-muted-foreground">
        Data: {new Date(i.issueDate).toLocaleDateString('it-IT')}
        {i.dueDate && ` · Scadenza: ${new Date(i.dueDate).toLocaleDateString('it-IT')}`}
      </p>
      <ActionsCell invoice={i} actions={actions} />
    </div>
  );
}
