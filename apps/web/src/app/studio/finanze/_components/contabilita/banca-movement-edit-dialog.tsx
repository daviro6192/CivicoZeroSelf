'use client';

import { type ReactElement, useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { api } from '@/lib/api-client';
import type { BankMovementResponseDto } from '@civicozero/shared/dto/finance';

interface EditForm {
  date: string;
  description: string;
  amount: string;
}

function toForm(movement: BankMovementResponseDto): EditForm {
  return { date: movement.date.slice(0, 10), description: movement.description, amount: String(movement.amount) };
}

function isValid(form: EditForm): boolean {
  return Boolean(form.date && form.description.trim().length >= 1 && Number(form.amount) > 0);
}

function EditFields({
  form,
  onChange,
}: {
  form: EditForm;
  onChange: (patch: Partial<EditForm>) => void;
}): ReactElement {
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-xs text-muted-foreground">Data</label>
        <DatePicker
          value={form.date}
          onChange={(v) => {
            onChange({ date: v });
          }}
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-muted-foreground">Descrizione</label>
        <Input
          value={form.description}
          onChange={(e) => {
            onChange({ description: e.target.value });
          }}
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-muted-foreground">Importo</label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={form.amount}
          onChange={(e) => {
            onChange({ amount: e.target.value });
          }}
        />
      </div>
    </div>
  );
}

export function MovementEditDialog({
  movement,
  onClose,
  onSaved,
}: {
  movement: BankMovementResponseDto;
  onClose: () => void;
  onSaved: () => void;
}): ReactElement {
  const [form, setForm] = useState<EditForm>(() => toForm(movement));
  const [saving, setSaving] = useState(false);

  const submit = async (): Promise<void> => {
    setSaving(true);
    try {
      await api(`/bank-movements/${movement.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          date: form.date,
          description: form.description.trim(),
          amount: Math.round((Number(form.amount) || 0) * 100) / 100,
        }),
      });
      toast.success('Movimento aggiornato');
      onSaved();
      onClose();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Modifica movimento</DialogTitle>
        </DialogHeader>
        <EditFields
          form={form}
          onChange={(patch) => {
            setForm((p) => ({ ...p, ...patch }));
          }}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Annulla
          </Button>
          <Button disabled={!isValid(form) || saving} onClick={() => void submit()}>
            {saving ? 'Salvataggio...' : 'Salva'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteMovementConfirm({
  open,
  deleting,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  deleting: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: () => void;
}): ReactElement {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminare il movimento?</AlertDialogTitle>
          <AlertDialogDescription>
            L&apos;operazione non è reversibile: il movimento verrà rimosso dall&apos;elenco.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Annulla</AlertDialogCancel>
          <AlertDialogAction
            disabled={deleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            Elimina
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function MovementActions({
  movement,
  onChanged,
}: {
  movement: BankMovementResponseDto;
  onChanged: () => void;
}): ReactElement {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const locked = movement.reconciled;

  const remove = async (): Promise<void> => {
    setDeleting(true);
    try {
      await api(`/bank-movements/${movement.id}`, { method: 'DELETE' });
      toast.success('Movimento eliminato');
      onChanged();
    } catch {
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8"
        disabled={locked}
        title={locked ? 'Movimento riconciliato: non modificabile' : 'Modifica'}
        onClick={() => {
          setEditOpen(true);
        }}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8 text-destructive hover:text-destructive"
        disabled={locked}
        title={locked ? 'Movimento riconciliato: non eliminabile' : 'Elimina'}
        onClick={() => {
          setDeleteOpen(true);
        }}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      {editOpen && (
        <MovementEditDialog
          movement={movement}
          onClose={() => {
            setEditOpen(false);
          }}
          onSaved={onChanged}
        />
      )}
      <DeleteMovementConfirm
        open={deleteOpen}
        deleting={deleting}
        onOpenChange={setDeleteOpen}
        onConfirm={() => void remove()}
      />
    </div>
  );
}
