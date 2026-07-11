'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

interface SupplierOption {
  id: string;
  company: string;
}

interface PaginatedSuppliers {
  data: SupplierOption[];
}

function useAvailableSuppliers(buildingId: string, open: boolean): { options: SupplierOption[]; loading: boolean } {
  const [options, setOptions] = useState<SupplierOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    const state = { active: true };
    setLoading(true);
    const run = async (): Promise<void> => {
      try {
        const [all, linked] = await Promise.all([
          api<PaginatedSuppliers>('/suppliers?limit=200'),
          api<PaginatedSuppliers>(`/suppliers?buildingId=${buildingId}&limit=200`),
        ]);
        const linkedIds = new Set(linked.data.map((s) => s.id));
        if (state.active) {
          setOptions(all.data.filter((s) => !linkedIds.has(s.id)));
        }
      } catch {
      } finally {
        if (state.active) {
          setLoading(false);
        }
      }
    };
    void run();
    return (): void => {
      state.active = false;
    };
  }, [open, buildingId]);

  return { options, loading };
}

export function LinkSupplierDialog({
  buildingId,
  open,
  onOpenChange,
  onLinked,
}: {
  buildingId: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onLinked: () => void;
}): ReactElement {
  const { options, loading } = useAvailableSuppliers(buildingId, open);
  const [selected, setSelected] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      setSelected('');
    }
  }, [open]);

  const handleLink = async (): Promise<void> => {
    if (!selected) {
      return;
    }
    setSaving(true);
    try {
      await api(`/suppliers/${selected}/buildings/${buildingId}`, { method: 'POST' });
      toast.success('Fornitore collegato');
      onOpenChange(false);
      onLinked();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Collega fornitore esistente</DialogTitle>
          <DialogDescription>Scegli un fornitore dello studio da collegare a questo immobile.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label>Fornitore</Label>
          <ComboSelect
            value={selected}
            onChange={setSelected}
            options={options.map((s) => ({ value: s.id, label: s.company }))}
            placeholder={loading ? 'Caricamento...' : 'Seleziona fornitore...'}
            searchable
            disabled={loading}
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={saving}
          >
            Annulla
          </Button>
          <Button
            onClick={() => {
              void handleLink();
            }}
            disabled={saving || !selected}
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Collega
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
