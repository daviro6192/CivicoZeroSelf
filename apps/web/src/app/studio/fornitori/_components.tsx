import { type ReactElement } from 'react';
import { Truck, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { formatPhoneIT } from '@/lib/format-phone';
import { SUPPLIER_CATEGORY_LABELS, labelFor } from '@/lib/enum-labels';

interface Supplier {
  id: string;
  company: string;
  contact: string;
  category: string;
  phone: string;
  rating?: number;
  ratingsCount: number;
  jobsCompleted: number;
}

interface SuppliersTableProps {
  filtered: Supplier[];
  onRowClick: (id: string) => void;
}

function CompanyCell({ name }: { name: string }): ReactElement {
  return (
    <div className="flex items-center gap-2">
      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Truck className="h-4 w-4 text-primary" />
      </div>
      <span className="font-medium">{name}</span>
    </div>
  );
}

function RatingPill({ rating, count }: { rating?: number; count: number }): ReactElement {
  if (count === 0) {
    return (
      <div className="inline-flex items-center gap-1 text-muted-foreground">
        <Star className="h-3.5 w-3.5" />
        <span className="text-xs">nessun voto</span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-1">
      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
      <span className="font-mono font-medium">{rating?.toFixed(1) ?? '-'}</span>
      <span className="text-xs text-muted-foreground">({count})</span>
    </div>
  );
}

const COLUMNS: DataListColumn<Supplier>[] = [
  { header: 'Azienda', cell: (s) => <CompanyCell name={s.company} /> },
  { header: 'Referente', cell: (s) => <span className="text-muted-foreground">{s.contact}</span> },
  {
    header: 'Categoria',
    cell: (s) => <Badge variant="secondary">{labelFor(SUPPLIER_CATEGORY_LABELS, s.category)}</Badge>,
  },
  { header: 'Telefono', cell: (s) => <span className="text-muted-foreground">{formatPhoneIT(s.phone)}</span> },
  {
    header: 'Rating',
    cell: (s) => <RatingPill rating={s.rating} count={s.ratingsCount} />,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Lavori',
    cell: (s) => <span className="font-mono">{s.jobsCompleted}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

function renderMobile(s: Supplier): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <CompanyCell name={s.company} />
        <RatingPill rating={s.rating} count={s.ratingsCount} />
      </div>
      <p className="text-xs text-muted-foreground truncate">
        {s.contact} &middot; {formatPhoneIT(s.phone)}
      </p>
      <div className="flex items-center gap-2 mt-3">
        <Badge variant="secondary">{labelFor(SUPPLIER_CATEGORY_LABELS, s.category)}</Badge>
        <span className="text-xs text-muted-foreground font-mono">
          {s.jobsCompleted} {s.jobsCompleted === 1 ? 'lavoro' : 'lavori'}
        </span>
      </div>
    </>
  );
}

export function SuppliersTable({ filtered, onRowClick }: SuppliersTableProps): ReactElement {
  return (
    <DataList
      data={filtered}
      columns={COLUMNS}
      rowKey={(s) => s.id}
      onRowClick={(s) => {
        onRowClick(s.id);
      }}
      renderMobile={renderMobile}
    />
  );
}
