'use client';

import { useState, useEffect, useCallback, type ReactElement } from 'react';
import { CreditCard, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import type { PlanResponseDto } from '@civicozero/shared/dto/plans';
import { PlansTable, PlanDialog, DeleteDialog } from './_components';

function PianiTopBar({ onCreate }: { onCreate: () => void }): ReactElement {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <CreditCard className="h-5 w-5 text-primary" />
        Gestione Piani
      </h2>
      <Button onClick={onCreate} size="sm">
        <Plus className="h-4 w-4 mr-2" />
        Nuovo
      </Button>
    </div>
  );
}

export default function PianiPage(): ReactElement {
  const [plans, setPlans] = useState<PlanResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [editPlan, setEditPlan] = useState<PlanResponseDto | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPlans(await api<PlanResponseDto[]>('/admin/plans'));
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = (): void => {
    setEditPlan(null);
    setDialogOpen(true);
  };
  const openEdit = (plan: PlanResponseDto): void => {
    setEditPlan(plan);
    setDialogOpen(true);
  };
  const closeDialog = (open: boolean): void => {
    setDialogOpen(open);
    if (!open) {
      setEditPlan(null);
    }
  };
  const handleDelete = async (): Promise<void> => {
    if (!deleteId) {
      return;
    }
    try {
      await api(`/admin/plans/${deleteId}`, { method: 'DELETE' });
      toast.success('Piano eliminato');
      void load();
    } catch {
    } finally {
      setDeleteId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PianiTopBar onCreate={openCreate} />
      <PlansTable rows={plans} onEdit={openEdit} onDelete={setDeleteId} />
      <PlanDialog
        open={dialogOpen}
        onOpenChange={closeDialog}
        onSaved={() => {
          void load();
        }}
        plan={editPlan}
      />
      <DeleteDialog
        open={deleteId !== null}
        onOpenChange={() => {
          setDeleteId(null);
        }}
        onDelete={() => {
          void handleDelete();
        }}
      />
    </div>
  );
}
