import { type ReactElement } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { StatusBadge } from '@/components/shared/status-badge';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

interface InfoField {
  label: string;
  value: string | undefined;
  mono?: boolean;
}

interface SupplierInfoSectionProps {
  fields: InfoField[];
}

export function SupplierInfoSection({ fields }: SupplierInfoSectionProps): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {fields.map((f) => (
            <div key={f.label} className="min-w-0">
              <p className="text-sm text-muted-foreground mb-1">{f.label}</p>
              <p className={`text-sm font-medium ${f.mono ? 'font-mono break-all' : 'break-words'}`}>{f.value}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface MaintenanceJob {
  id: string;
  title: string;
  buildingName: string;
  status: string;
  cost?: number | null;
}

const JOB_COLUMNS: DataListColumn<MaintenanceJob>[] = [
  {
    header: 'Titolo',
    cell: (j) => (
      <Link href={`/studio/interventi/${j.id}`} className="font-medium text-primary hover:underline">
        {j.title}
      </Link>
    ),
  },
  { header: 'Immobile', cell: (j) => j.buildingName },
  { header: 'Stato', cell: (j) => <StatusBadge status={j.status} /> },
  {
    header: 'Costo',
    cell: (j) => <span className="font-mono">{fmt(j.cost ?? 0)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

export function SupplierMaintenanceSection({ jobs }: { jobs: MaintenanceJob[] }): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        {jobs.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">Nessun intervento associato.</p>
        ) : (
          <DataList
            data={jobs}
            columns={JOB_COLUMNS}
            renderMobile={(j) => (
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/studio/interventi/${j.id}`}
                    className="text-sm font-medium text-primary hover:underline truncate"
                  >
                    {j.title}
                  </Link>
                  <span className="text-sm font-mono shrink-0">{fmt(j.cost ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground truncate">{j.buildingName}</span>
                  <StatusBadge status={j.status} />
                </div>
              </div>
            )}
            rowKey={(j) => j.id}
          />
        )}
      </CardContent>
    </Card>
  );
}

interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: string;
}

const INVOICE_COLUMNS: DataListColumn<Invoice>[] = [
  { header: 'Numero', cell: (i) => <span className="font-mono">{i.id}</span> },
  { header: 'Data', cell: (i) => new Date(i.date).toLocaleDateString('it-IT') },
  {
    header: 'Importo',
    cell: (i) => <span className="font-mono">{fmt(i.amount)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  { header: 'Stato', cell: (i) => <StatusBadge status={i.status} /> },
];

export function SupplierPaymentsSection({ invoices }: { invoices: Invoice[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fatture</CardTitle>
      </CardHeader>
      <CardContent>
        <DataList
          data={invoices}
          columns={INVOICE_COLUMNS}
          renderMobile={(i) => (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-mono truncate">{i.id}</span>
                <span className="text-sm font-mono">{fmt(i.amount)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">{new Date(i.date).toLocaleDateString('it-IT')}</span>
                <StatusBadge status={i.status} />
              </div>
            </div>
          )}
          rowKey={(i) => i.id}
        />
      </CardContent>
    </Card>
  );
}
