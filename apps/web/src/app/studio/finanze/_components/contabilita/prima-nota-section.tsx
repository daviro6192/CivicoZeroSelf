'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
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
import { ComboSelect } from '@/components/ui/combo-select';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { api } from '@/lib/api-client';
import type { JournalEntryResponseDto } from '@civicozero/shared/dto/finance';
import { JOURNAL_SOURCE_TYPES, JOURNAL_SOURCE_TYPE_LABELS } from '@civicozero/shared/types/enums';
import { EntryCard, PrimaNotaEmpty, type EntryActions } from './prima-nota-views';
import { SpesaManualeDialog } from './spesa-manuale-dialog';

interface JournalFilters extends Record<string, string | undefined> {
  buildingId: string;
  fiscalYear: string;
  sourceType: string;
}

interface PrimaNotaSectionProps {
  buildingId: string;
  readOnly?: boolean;
}

function yearOptions(): { value: string; label: string }[] {
  const current = new Date().getFullYear();
  const years = [{ value: '', label: 'Tutti gli esercizi' }];
  for (let y = current + 1; y >= current - 4; y--) {
    years.push({ value: String(y), label: String(y) });
  }
  return years;
}

function useJournalQuery(
  buildingId: string,
): ReturnType<typeof usePaginatedQuery<JournalEntryResponseDto, JournalFilters>> {
  const q = usePaginatedQuery<JournalEntryResponseDto, JournalFilters>({
    endpoint: '/accounting/journal',
    initialFilters: { buildingId: buildingId || 'none', fiscalYear: '', sourceType: '' },
    errorMessage: 'Errore caricamento prima nota',
  });
  const currentBuilding = q.filters.buildingId;
  const setFilter = q.setFilter;
  useEffect(() => {
    const desired = buildingId || 'none';
    if (currentBuilding !== desired) {
      setFilter('buildingId', desired);
    }
  }, [buildingId, currentBuilding, setFilter]);
  return q;
}

interface ConfirmState {
  entry: JournalEntryResponseDto;
  action: 'reverse' | 'delete';
}

function ConfirmDialog({
  state,
  onOpenChange,
  onConfirm,
}: {
  state: ConfirmState | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}): ReactElement {
  const isReverse = state?.action === 'reverse';
  return (
    <AlertDialog open={state !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{isReverse ? 'Stornare la scrittura?' : 'Eliminare la scrittura?'}</AlertDialogTitle>
          <AlertDialogDescription>
            {isReverse
              ? 'Verrà registrata una scrittura di storno con dare e avere invertiti.'
              : 'La scrittura non bloccata verrà eliminata definitivamente.'}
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

function JournalFiltersRow({
  fiscalYear,
  sourceType,
  onChange,
}: {
  fiscalYear: string;
  sourceType: string;
  onChange: (key: 'fiscalYear' | 'sourceType', value: string) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-md">
      <ComboSelect
        label="Esercizio"
        value={fiscalYear}
        onChange={(v) => {
          onChange('fiscalYear', v);
        }}
        options={yearOptions()}
      />
      <ComboSelect
        label="Origine"
        value={sourceType}
        onChange={(v) => {
          onChange('sourceType', v);
        }}
        options={[
          { value: '', label: 'Tutte le origini' },
          ...JOURNAL_SOURCE_TYPES.map((t) => ({ value: t, label: JOURNAL_SOURCE_TYPE_LABELS[t] })),
        ]}
      />
    </div>
  );
}

function PrimaNotaToolbar({
  fiscalYear,
  sourceType,
  readOnly,
  onFilter,
  onNewSpesa,
}: {
  fiscalYear: string;
  sourceType: string;
  readOnly: boolean;
  onFilter: (key: 'fiscalYear' | 'sourceType', value: string) => void;
  onNewSpesa: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <JournalFiltersRow fiscalYear={fiscalYear} sourceType={sourceType} onChange={onFilter} />
      {!readOnly && (
        <Button size="sm" className="shrink-0" onClick={onNewSpesa}>
          <Plus className="mr-2 h-4 w-4" />
          Registra spesa
        </Button>
      )}
    </div>
  );
}

function JournalList({
  entries,
  loading,
  actions,
}: {
  entries: JournalEntryResponseDto[];
  loading: boolean;
  actions?: EntryActions;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (entries.length === 0) {
    return <PrimaNotaEmpty />;
  }
  return (
    <div className="space-y-3">
      {entries.map((entry) => (
        <EntryCard key={entry.id} entry={entry} actions={actions} />
      ))}
    </div>
  );
}

function useEntryActions(reload: () => Promise<void>): {
  confirm: ConfirmState | null;
  setConfirm: (state: ConfirmState | null) => void;
  runAction: () => Promise<void>;
  handleLock: (entry: JournalEntryResponseDto) => Promise<void>;
} {
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const runAction = async (): Promise<void> => {
    if (!confirm) {
      return;
    }
    const { entry, action } = confirm;
    try {
      if (action === 'reverse') {
        await api(`/accounting/journal/${entry.id}/reverse`, { method: 'POST', body: JSON.stringify({}) });
        toast.success('Scrittura stornata');
      } else {
        await api(`/accounting/journal/${entry.id}`, { method: 'DELETE' });
        toast.success('Scrittura eliminata');
      }
      setConfirm(null);
      await reload();
    } catch {}
  };

  const handleLock = async (entry: JournalEntryResponseDto): Promise<void> => {
    try {
      await api(`/accounting/journal/${entry.id}/lock`, { method: 'POST', body: JSON.stringify({}) });
      toast.success('Scrittura bloccata');
      await reload();
    } catch {}
  };

  return { confirm, setConfirm, runAction, handleLock };
}

export function PrimaNotaSection({ buildingId, readOnly = false }: PrimaNotaSectionProps): ReactElement {
  const q = useJournalQuery(buildingId);
  const { confirm, setConfirm, runAction, handleLock } = useEntryActions(q.reload);
  const [spesaOpen, setSpesaOpen] = useState(false);

  const actions: EntryActions | undefined = readOnly
    ? undefined
    : {
        onLock: (entry): void => void handleLock(entry),
        onReverse: (entry): void => {
          setConfirm({ entry, action: 'reverse' });
        },
        onDelete: (entry): void => {
          setConfirm({ entry, action: 'delete' });
        },
      };

  return (
    <div className="space-y-4">
      <PrimaNotaToolbar
        fiscalYear={q.filters.fiscalYear}
        sourceType={q.filters.sourceType}
        readOnly={readOnly}
        onFilter={(key, value) => {
          q.setFilter(key, value);
        }}
        onNewSpesa={() => {
          setSpesaOpen(true);
        }}
      />
      <JournalList entries={q.data} loading={q.loading} actions={actions} />
      {q.data.length > 0 && (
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
      <ConfirmDialog
        state={confirm}
        onOpenChange={(v) => {
          if (!v) {
            setConfirm(null);
          }
        }}
        onConfirm={() => void runAction()}
      />
      <SpesaManualeDialog
        open={spesaOpen}
        buildingId={buildingId}
        onClose={() => {
          setSpesaOpen(false);
        }}
        onSaved={() => void q.reload()}
      />
    </div>
  );
}
