'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { api } from '@/lib/api-client';
import type { TransactionResponseDto } from '@civicozero/shared/dto/finance';

interface Props {
  open: boolean;
  buildingId: string;
  maintenanceId: string;
  onClose: () => void;
  onLinked: () => void;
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

function useUnlinkedInvoices(open: boolean, buildingId: string): { items: TransactionResponseDto[]; loading: boolean } {
  const [items, setItems] = useState<TransactionResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open || !buildingId) {
      return;
    }
    setLoading(true);
    let cancelled = false;
    api<PaginatedResponse<TransactionResponseDto>>(
      `/transactions?buildingId=${buildingId}&type=uscita&unlinkedOnly=true&limit=100`,
    )
      .then((res) => {
        if (!cancelled) {
          setItems(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return (): void => {
      cancelled = true;
    };
  }, [open, buildingId]);
  return { items, loading };
}

function useSelection(): { selected: Set<string>; toggle: (id: string) => void; clear: () => void } {
  const [selected, setSelected] = useState(new Set<string>());
  const toggle = useCallback((id: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);
  const clear = useCallback((): void => {
    setSelected(new Set<string>());
  }, []);
  return { selected, toggle, clear };
}

async function linkInvoices(ids: string[], maintenanceId: string): Promise<void> {
  for (const id of ids) {
    await api(`/transactions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ maintenanceId }),
    });
  }
}

function InvoiceRow({
  invoice,
  selected,
  onToggle,
}: {
  invoice: TransactionResponseDto;
  selected: boolean;
  onToggle: () => void;
}): ReactElement {
  return (
    <label className="flex items-start gap-3 p-3 rounded-md border bg-card cursor-pointer hover:bg-muted/30">
      <Checkbox checked={selected} onCheckedChange={onToggle} className="mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0 text-sm">
        <p className="font-medium truncate">{invoice.description}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
          <span>{fmtDate(invoice.date)}</span>
          {invoice.supplierName && <span>· {invoice.supplierName}</span>}
        </div>
      </div>
      <span className="text-sm font-semibold shrink-0 font-mono">{fmtAmount(invoice.amount)}</span>
    </label>
  );
}

function DialogBody({
  items,
  loading,
  selected,
  onToggle,
}: {
  items: TransactionResponseDto[];
  loading: boolean;
  selected: Set<string>;
  onToggle: (id: string) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">Nessuna fattura disponibile per questo immobile.</p>
    );
  }
  return (
    <div className="space-y-2 max-h-[50vh] overflow-y-auto">
      {items.map((it) => (
        <InvoiceRow
          key={it.id}
          invoice={it}
          selected={selected.has(it.id)}
          onToggle={() => {
            onToggle(it.id);
          }}
        />
      ))}
    </div>
  );
}

export function LinkInvoiceDialog({ open, buildingId, maintenanceId, onClose, onLinked }: Props): ReactElement | null {
  const router = useRouter();
  const { items, loading } = useUnlinkedInvoices(open, buildingId);
  const { selected, toggle, clear } = useSelection();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      clear();
    }
  }, [open, clear]);

  if (!open) {
    return null;
  }

  const handleLink = async (): Promise<void> => {
    setSubmitting(true);
    try {
      await linkInvoices(Array.from(selected), maintenanceId);
      toast.success(selected.size === 1 ? 'Fattura collegata' : `${String(selected.size)} fatture collegate`);
      onLinked();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Errore collegamento fattura');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateNew = (): void => {
    const params = new URLSearchParams({ maintenanceId, buildingId });
    router.push(`/studio/finanze/nuova-transazione?${params.toString()}`);
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
        }
      }}
    >
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base sm:text-lg">Collega fatture</AlertDialogTitle>
          <AlertDialogDescription>
            Seleziona una o più fatture esistenti di questo immobile da collegare a questo intervento. Puoi anche
            crearne una nuova già collegata.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <DialogBody items={items} loading={loading} selected={selected} onToggle={toggle} />
        <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2">
          <Button variant="outline" onClick={handleCreateNew} disabled={submitting} type="button">
            <Plus className="h-4 w-4 mr-2" />
            Crea nuova
          </Button>
          <div className="flex flex-col-reverse sm:flex-row gap-2">
            <AlertDialogCancel disabled={submitting}>Annulla</AlertDialogCancel>
            <AlertDialogAction
              disabled={submitting || selected.size === 0}
              onClick={(e) => {
                e.preventDefault();
                void handleLink();
              }}
            >
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
              Collega {selected.size > 0 ? `(${String(selected.size)})` : ''}
            </AlertDialogAction>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
