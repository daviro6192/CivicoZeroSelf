'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { Loader2, Check } from 'lucide-react';
import { ComboSelect } from '@/components/ui/combo-select';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

interface AssemblyOption {
  id: string;
  title: string;
  date: string;
  status: string;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

interface ApproveReportDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  reportId: string | undefined;
  buildingId: string;
  onApproved: () => void;
}

export function ApproveReportDialog({
  open,
  onOpenChange,
  reportId,
  buildingId,
  onApproved,
}: ApproveReportDialogProps): ReactElement {
  const [assemblies, setAssemblies] = useState<AssemblyOption[]>([]);
  const [selected, setSelected] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !buildingId) {
      return;
    }
    void api<PaginatedResponse<AssemblyOption>>(`/assemblies?buildingId=${buildingId}&limit=50`)
      .then((res) => {
        setAssemblies(res.data);
      })
      .catch(() => {});
  }, [open, buildingId]);

  const handleSubmit = async (): Promise<void> => {
    if (!reportId || !selected) {
      return;
    }
    setSubmitting(true);
    try {
      await api(`/annual-reports/${reportId}/approve`, {
        method: 'POST',
        body: JSON.stringify({ assemblyId: selected }),
      });
      toast.success('Rendiconto approvato');
      onApproved();
      onOpenChange(false);
      setSelected('');
    } catch {
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Approva rendiconto</DialogTitle>
          <DialogDescription>Seleziona l&apos;assemblea che ha approvato il rendiconto</DialogDescription>
        </DialogHeader>
        <ComboSelect
          label="Assemblea"
          value={selected}
          onChange={setSelected}
          options={assemblies.map((a) => ({
            value: a.id,
            label: `${a.title} - ${new Date(a.date).toLocaleDateString('it-IT')}`,
          }))}
          searchable
          placeholder="Seleziona assemblea"
        />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Annulla
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={submitting || !selected}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
            Approva
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
