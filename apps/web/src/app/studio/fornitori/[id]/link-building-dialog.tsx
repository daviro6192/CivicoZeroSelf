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

interface BuildingOption {
  id: string;
  name: string;
}

interface PaginatedBuildings {
  data: BuildingOption[];
}

function useAvailableBuildings(linkedKey: string, open: boolean): { options: BuildingOption[]; loading: boolean } {
  const [options, setOptions] = useState<BuildingOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    const state = { active: true };
    setLoading(true);
    const run = async (): Promise<void> => {
      try {
        const all = await api<PaginatedBuildings>('/buildings?limit=200');
        const excluded = new Set(linkedKey ? linkedKey.split(',') : []);
        if (state.active) {
          setOptions(all.data.filter((b) => !excluded.has(b.id)));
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
  }, [open, linkedKey]);

  return { options, loading };
}

export function LinkBuildingDialog({
  supplierId,
  linkedIds,
  open,
  onOpenChange,
  onLinked,
}: {
  supplierId: string;
  linkedIds: string[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onLinked: () => void;
}): ReactElement {
  const { options, loading } = useAvailableBuildings(linkedIds.join(','), open);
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
      await api(`/suppliers/${supplierId}/buildings/${selected}`, { method: 'POST' });
      toast.success('Immobile collegato');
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
          <DialogTitle>Collega immobile</DialogTitle>
          <DialogDescription>Scegli un immobile dello studio da collegare a questo fornitore.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label>Immobile</Label>
          <ComboSelect
            value={selected}
            onChange={setSelected}
            options={options.map((b) => ({ value: b.id, label: b.name }))}
            placeholder={loading ? 'Caricamento...' : 'Seleziona immobile...'}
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
