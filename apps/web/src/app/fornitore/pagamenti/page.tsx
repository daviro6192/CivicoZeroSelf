'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { CreditCard, Receipt, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { api } from '@/lib/api-client';

import type { SupplierPaymentDto } from '@civicozero/shared/dto/suppliers';

function fmtAmount(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

const PAYMENT_COLUMNS: DataListColumn<SupplierPaymentDto>[] = [
  { header: 'Numero', cell: (p) => <span className="font-mono">{p.id.slice(0, 8)}</span> },
  { header: 'Descrizione', cell: (p) => <span className="font-medium text-gray-800">{p.description}</span> },
  { header: 'Immobile', cell: (p) => p.buildingName },
  { header: 'Data', cell: (p) => new Date(p.date).toLocaleDateString('it-IT') },
  { header: 'Importo', cell: (p) => <span className="font-mono">{fmtAmount(p.amount)}</span> },
];

function PaymentsTable({ payments }: { payments: SupplierPaymentDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pagamenti Ricevuti</CardTitle>
      </CardHeader>
      <CardContent>
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Nessun pagamento registrato</p>
        ) : (
          <DataList
            data={payments}
            columns={PAYMENT_COLUMNS}
            renderMobile={(p) => (
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.description}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      <span className="font-mono">{p.id.slice(0, 8)}</span> - {p.buildingName}
                    </p>
                  </div>
                  <span className="font-mono text-sm shrink-0">{fmtAmount(p.amount)}</span>
                </div>
                <p className="text-xs text-muted-foreground">{new Date(p.date).toLocaleDateString('it-IT')}</p>
              </div>
            )}
            rowKey={(p) => p.id}
          />
        )}
      </CardContent>
    </Card>
  );
}

export default function SupplierPaymentsPage(): ReactElement {
  const [payments, setPayments] = useState<SupplierPaymentDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void api<SupplierPaymentDto[]>('/suppliers/me/payments')
      .then((data) => {
        setPayments(data);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const total = payments.reduce((sum, p) => sum + p.amount, 0);
  const lastMonth = payments.filter((p) => {
    const d = new Date(p.date);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const lastMonthTotal = lastMonth.reduce((sum, p) => sum + p.amount, 0);

  if (loading) {
    return (
      <div>
        <PageHeader title="Pagamenti" description="Riepilogo delle fatture e dei pagamenti" />
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Pagamenti" description="Riepilogo delle fatture e dei pagamenti" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        <StatCard
          icon={CreditCard}
          label="Totale Ricevuto"
          value={total.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}
        />
        <StatCard
          icon={Receipt}
          label="Mese Corrente"
          value={lastMonthTotal.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}
        />
      </div>
      <PaymentsTable payments={payments} />
    </div>
  );
}
