'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2, Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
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
import type { ApplyBalanceProposalDto, BalanceSheetLineProposalDto } from '@civicozero/shared';

interface Props {
  proposals: BalanceSheetLineProposalDto[];
  open: boolean;
  onClose: () => void;
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

function ProposalRow({
  proposal,
  selected,
  onToggle,
}: {
  proposal: BalanceSheetLineProposalDto;
  selected: boolean;
  onToggle: () => void;
}): ReactElement {
  const isUpdate = proposal.existingAmount !== undefined;
  return (
    <label className="flex items-start gap-3 p-3 rounded-md border bg-card cursor-pointer hover:bg-muted/30">
      <Checkbox checked={selected} onCheckedChange={onToggle} className="mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0 text-sm">
        <div className="font-medium break-words">
          {proposal.category}
          {proposal.supplierName ? ` — ${proposal.supplierName}` : ''}
        </div>
        <div className="text-xs text-muted-foreground mt-0.5">Consuntivo {proposal.year}</div>
        <div className="text-xs mt-1 inline-flex items-center gap-1 flex-wrap">
          {isUpdate ? (
            <>
              <span>Attuale {fmt(proposal.existingAmount ?? 0)}</span>
              <Plus className="h-3 w-3" />
              <span className="font-medium">{fmt(proposal.amount)}</span>
              <span className="text-muted-foreground">= {fmt((proposal.existingAmount ?? 0) + proposal.amount)}</span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Plus className="h-3 w-3" /> Nuova riga {fmt(proposal.amount)}
            </span>
          )}
        </div>
      </div>
    </label>
  );
}

function useProposalSelection(
  proposals: BalanceSheetLineProposalDto[],
  open: boolean,
): { selected: Set<number>; toggle: (i: number) => void } {
  const [selected, setSelected] = useState(new Set<number>());
  useEffect(() => {
    if (open) {
      setSelected(new Set(proposals.map((_, i) => i)));
    }
  }, [open, proposals]);
  const toggle = (i: number): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) {
        next.delete(i);
      } else {
        next.add(i);
      }
      return next;
    });
  };
  return { selected, toggle };
}

async function applyProposals(proposals: BalanceSheetLineProposalDto[], selected: Set<number>): Promise<number> {
  const accepted = proposals.filter((_, i) => selected.has(i));
  for (const p of accepted) {
    const body: ApplyBalanceProposalDto = {
      buildingId: p.buildingId,
      year: p.year,
      category: p.category,
      amount: p.amount,
      supplierId: p.supplierId,
    };
    await api('/balance-sheets/apply-proposal', { method: 'POST', body: JSON.stringify(body) });
  }
  return accepted.length;
}

export function BalanceProposalDialog({ proposals, open, onClose }: Props): ReactElement | null {
  const { selected, toggle } = useProposalSelection(proposals, open);
  const [submitting, setSubmitting] = useState(false);

  if (!open || proposals.length === 0) {
    return null;
  }

  const apply = async (): Promise<void> => {
    setSubmitting(true);
    try {
      const count = await applyProposals(proposals, selected);
      if (count > 0) {
        toast.success(count === 1 ? 'Voce aggiunta al consuntivo' : `${String(count)} voci aggiunte al consuntivo`);
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Errore aggiornamento bilancio');
    } finally {
      setSubmitting(false);
    }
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
          <AlertDialogTitle className="text-base sm:text-lg">
            {proposals.length === 1
              ? 'Aggiungi al consuntivo?'
              : `${String(proposals.length)} proposte per il consuntivo`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Aggiungi le voci selezionate al bilancio consuntivo dell anno corrispondente. Le voci esistenti vengono
            sommate.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2 max-h-[50vh] overflow-y-auto">
          {proposals.map((p, i) => (
            <ProposalRow
              key={i}
              proposal={p}
              selected={selected.has(i)}
              onToggle={() => {
                toggle(i);
              }}
            />
          ))}
        </div>
        <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <AlertDialogCancel disabled={submitting}>Non ora</AlertDialogCancel>
          <AlertDialogAction
            disabled={submitting || selected.size === 0}
            onClick={(e) => {
              e.preventDefault();
              void apply();
            }}
          >
            {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
            Aggiungi {selected.size > 0 ? `(${String(selected.size)})` : ''}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
