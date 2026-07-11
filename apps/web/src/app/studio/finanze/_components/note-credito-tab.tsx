'use client';

import { type ReactElement, useState, useEffect } from 'react';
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
import { toast } from 'sonner';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { CreditNoteResponseDto } from '@civicozero/shared/dto/finance';
import { CreateNoteDialog } from './note-credito-create-dialog';
import { FiltersBar, ListBody, type CondominoOption, type Filters } from './note-credito-views';

interface CreditNoteFilters extends Record<string, string | undefined> {
  buildingId: string;
  type: string;
  condominoId: string;
  includeVoided: string;
}

interface CondominoFilters extends Record<string, string | undefined> {
  buildingId: string;
}

interface NoteCreditoTabProps {
  selectedBuilding: string;
}

function useCondominoOptions(buildingId: string): CondominoOption[] {
  const { data, filters, setFilter } = usePaginatedQuery<CondominoOption, CondominoFilters>({
    endpoint: '/condomini',
    initialFilters: { buildingId: buildingId || 'none' },
    initialLimit: 100,
    errorMessage: 'Errore nel caricamento dei condomini',
  });

  useEffect(() => {
    const desired = buildingId || 'none';
    if (filters.buildingId !== desired) {
      setFilter('buildingId', desired);
    }
  }, [buildingId, filters.buildingId, setFilter]);

  return buildingId ? data : [];
}

function useNotesQuery(
  selectedBuilding: string,
): ReturnType<typeof usePaginatedQuery<CreditNoteResponseDto, CreditNoteFilters>> {
  const q = usePaginatedQuery<CreditNoteResponseDto, CreditNoteFilters>({
    endpoint: '/credit-notes',
    initialFilters: {
      buildingId: selectedBuilding || 'none',
      type: '',
      condominoId: '',
      includeVoided: '',
    },
    errorMessage: 'Errore caricamento note di credito',
  });
  const currentBuilding = q.filters.buildingId;
  const setFilter = q.setFilter;
  useEffect(() => {
    const desired = selectedBuilding || 'none';
    if (currentBuilding !== desired) {
      setFilter('buildingId', desired);
    }
  }, [selectedBuilding, currentBuilding, setFilter]);
  return q;
}

interface VoidDialogProps {
  target: CreditNoteResponseDto | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

function VoidConfirmDialog({ target, onOpenChange, onConfirm }: VoidDialogProps): ReactElement {
  return (
    <AlertDialog open={target !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Annullare la nota di credito?</AlertDialogTitle>
          <AlertDialogDescription>
            La transazione collegata sarà disattivata e l&apos;importo restituito alla rata.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annulla</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Conferma</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function NoteCreditoTab({ selectedBuilding }: NoteCreditoTabProps): ReactElement {
  const [createOpen, setCreateOpen] = useState(false);
  const [voidTarget, setVoidTarget] = useState<CreditNoteResponseDto | null>(null);
  const q = useNotesQuery(selectedBuilding);
  const condomini = useCondominoOptions(selectedBuilding);

  const viewFilters: Filters = {
    type: q.filters.type,
    condominoId: q.filters.condominoId,
    includeVoided: q.filters.includeVoided === 'true',
  };

  function handleFiltersChange(next: Filters): void {
    q.setFilter('type', next.type);
    q.setFilter('condominoId', next.condominoId);
    q.setFilter('includeVoided', next.includeVoided ? 'true' : '');
  }

  const handleVoid = async (): Promise<void> => {
    if (!voidTarget) {
      return;
    }
    try {
      await api(`/credit-notes/${voidTarget.id}/void`, { method: 'POST' });
      toast.success('Nota di credito annullata');
      setVoidTarget(null);
      await q.reload();
    } catch {}
  };

  return (
    <div>
      <FiltersBar
        filters={viewFilters}
        onChange={handleFiltersChange}
        condomini={condomini}
        onCreate={() => {
          setCreateOpen(true);
        }}
        disableCreate={!selectedBuilding}
      />
      <ListBody loading={q.loading} notes={selectedBuilding ? q.data : []} onVoid={setVoidTarget} />
      {selectedBuilding && q.data.length > 0 && (
        <PaginationControls
          page={q.page}
          totalPages={q.totalPages}
          total={q.total}
          limit={q.limit}
          hasNext={q.hasNext}
          hasPrev={q.hasPrev}
          onPageChange={q.setPage}
        />
      )}
      <CreateNoteDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        buildingId={selectedBuilding}
        condomini={condomini}
        onCreated={() => {
          void q.reload();
        }}
      />
      <VoidConfirmDialog
        target={voidTarget}
        onOpenChange={(v) => {
          if (!v) {
            setVoidTarget(null);
          }
        }}
        onConfirm={() => void handleVoid()}
      />
    </div>
  );
}
