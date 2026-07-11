import { type ReactElement } from 'react';
import { CreditCard, Download, Receipt } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { cn } from '@/lib/utils';

interface Subscription {
  id: string;
  studioName: string;
  plan: string;
  status: string;
  renewalDate: string;
  amount: number;
}

interface Payment {
  id: string;
  studioName: string;
  amount: number;
  date: string;
  status: string;
  invoiceId: string;
}

function fmtAmount(amount: number): string {
  if (amount === 0) {
    return 'Gratuito';
  }
  return amount.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

function fmtDate(d: string): string {
  return d === '-' ? '-' : new Date(d).toLocaleDateString('it-IT');
}

function StatusPill({
  status,
  statusColors,
  statusLabels,
}: {
  status: string;
  statusColors: Record<string, string>;
  statusLabels: Record<string, string>;
}): ReactElement {
  return (
    <Badge variant="outline" className={cn(statusColors[status])}>
      {statusLabels[status]}
    </Badge>
  );
}

interface SubscriptionTableProps {
  subscriptions: Subscription[];
  statusColors: Record<string, string>;
  statusLabels: Record<string, string>;
}

export function SubscriptionTable({ subscriptions, statusColors, statusLabels }: SubscriptionTableProps): ReactElement {
  const columns: DataListColumn<Subscription>[] = [
    { header: 'Studio', cell: (s) => <span className="font-medium">{s.studioName}</span> },
    { header: 'Piano', cell: (s) => <Badge variant="outline">{s.plan}</Badge> },
    {
      header: 'Stato',
      cell: (s) => <StatusPill status={s.status} statusColors={statusColors} statusLabels={statusLabels} />,
    },
    { header: 'Rinnovo', cell: (s) => <span className="text-muted-foreground">{fmtDate(s.renewalDate)}</span> },
    { header: 'Importo', cell: (s) => fmtAmount(s.amount) },
  ];
  const renderMobile = (s: Subscription): ReactElement => (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-sm flex-1 min-w-0 truncate">{s.studioName}</p>
        <StatusPill status={s.status} statusColors={statusColors} statusLabels={statusLabels} />
      </div>
      <div className="flex items-center gap-2 mb-2">
        <Badge variant="outline">{s.plan}</Badge>
        <span className="text-sm font-medium">{fmtAmount(s.amount)}</span>
      </div>
      <p className="text-xs text-muted-foreground">Rinnovo: {fmtDate(s.renewalDate)}</p>
    </>
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-primary" />
          Elenco Abbonamenti
        </CardTitle>
      </CardHeader>
      <CardContent>
        <DataList data={subscriptions} columns={columns} rowKey={(s) => s.id} renderMobile={renderMobile} />
      </CardContent>
    </Card>
  );
}

interface PaymentTableProps {
  payments: Payment[];
  statusColors: Record<string, string>;
  statusLabels: Record<string, string>;
}

export function PaymentTable({ payments, statusColors, statusLabels }: PaymentTableProps): ReactElement {
  const columns: DataListColumn<Payment>[] = [
    { header: 'Studio', cell: (p) => <span className="font-medium">{p.studioName}</span> },
    { header: 'Importo', cell: (p) => fmtAmount(p.amount) },
    { header: 'Data', cell: (p) => <span className="text-muted-foreground">{fmtDate(p.date)}</span> },
    {
      header: 'Stato',
      cell: (p) => <StatusPill status={p.status} statusColors={statusColors} statusLabels={statusLabels} />,
    },
    {
      header: 'Fattura',
      cell: (p) => (
        <Button variant="ghost" size="sm">
          <Download className="h-4 w-4 mr-1" />
          {p.invoiceId}
        </Button>
      ),
    },
  ];
  const renderMobile = (p: Payment): ReactElement => (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-sm flex-1 min-w-0 truncate">{p.studioName}</p>
        <StatusPill status={p.status} statusColors={statusColors} statusLabels={statusLabels} />
      </div>
      <p className="text-sm font-medium mb-1">{fmtAmount(p.amount)}</p>
      <div className="mt-2 space-y-2">
        <p className="text-xs text-muted-foreground">{fmtDate(p.date)}</p>
        <Button variant="ghost" size="sm" className="w-full justify-start px-2 max-w-full">
          <Download className="h-3.5 w-3.5 mr-1 shrink-0" />
          <span className="truncate">{p.invoiceId}</span>
        </Button>
      </div>
    </>
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-primary" />
          Elenco Pagamenti
        </CardTitle>
      </CardHeader>
      <CardContent>
        <DataList data={payments} columns={columns} rowKey={(p) => p.id} renderMobile={renderMobile} />
      </CardContent>
    </Card>
  );
}
