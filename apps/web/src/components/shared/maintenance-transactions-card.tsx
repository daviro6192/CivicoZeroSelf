'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Receipt, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { LinkInvoiceDialog } from '@/components/shared/link-invoice-dialog';
import type { TransactionResponseDto } from '@civicozero/shared/dto/finance';

interface Props {
  maintenanceId: string;
  buildingId?: string;
  canEdit?: boolean;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

function fmtAmount(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

function fmtDate(d: string): string {
  return new Date(d).toLocaleDateString('it-IT');
}

function useLinkedInvoices(maintenanceId: string): {
  items: TransactionResponseDto[];
  loading: boolean;
  reload: () => void;
} {
  const [items, setItems] = useState<TransactionResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback((): void => {
    setLoading(true);
    api<PaginatedResponse<TransactionResponseDto>>(`/transactions?maintenanceId=${maintenanceId}&limit=50`)
      .then((res) => {
        setItems(res.data);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, [maintenanceId]);
  useEffect(() => {
    load();
  }, [load]);
  return { items, loading, reload: load };
}

function InvoiceList({ items }: { items: TransactionResponseDto[] }): ReactElement {
  return (
    <div className="space-y-2">
      {items.map((t) => (
        <Link
          key={t.id}
          href={`/studio/finanze/${t.id}`}
          className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-background hover:bg-muted/40 transition-colors"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{t.description}</p>
            <p className="text-xs text-muted-foreground">{fmtDate(t.date)}</p>
          </div>
          <span className="text-sm font-semibold shrink-0">{fmtAmount(t.amount)}</span>
        </Link>
      ))}
    </div>
  );
}

export function MaintenanceTransactionsCard({ maintenanceId, buildingId, canEdit }: Props): ReactElement | null {
  const { items, loading, reload } = useLinkedInvoices(maintenanceId);
  const [linkOpen, setLinkOpen] = useState(false);

  if (loading) {
    return null;
  }
  if (items.length === 0 && !canEdit) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <CardTitle className="flex items-center gap-2">
          <Receipt className="h-5 w-5" />
          Fatture collegate ({items.length})
        </CardTitle>
        {canEdit && buildingId && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLinkOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1" /> Collega fattura
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nessuna fattura collegata.</p>
        ) : (
          <InvoiceList items={items} />
        )}
      </CardContent>
      {canEdit && buildingId && (
        <LinkInvoiceDialog
          open={linkOpen}
          buildingId={buildingId}
          maintenanceId={maintenanceId}
          onClose={() => {
            setLinkOpen(false);
          }}
          onLinked={reload}
        />
      )}
    </Card>
  );
}
