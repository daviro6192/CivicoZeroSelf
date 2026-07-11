'use client';

import { type ReactElement, useState } from 'react';
import { ChevronDown, ChevronUp, Lock, Undo2, Trash2, BookOpen } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import type { JournalEntryResponseDto } from '@civicozero/shared/dto/finance';
import { JOURNAL_SOURCE_TYPE_LABELS } from '@civicozero/shared/types/enums';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

function fmtDate(d: string): string {
  return new Date(d).toLocaleDateString('it-IT');
}

export interface EntryActions {
  onLock: (entry: JournalEntryResponseDto) => void;
  onReverse: (entry: JournalEntryResponseDto) => void;
  onDelete: (entry: JournalEntryResponseDto) => void;
}

function EntryBadges({ entry }: { entry: JournalEntryResponseDto }): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant="outline">{JOURNAL_SOURCE_TYPE_LABELS[entry.sourceType]}</Badge>
      {entry.lockedAt && (
        <Badge variant="secondary">
          <Lock className="mr-1 h-3 w-3" />
          Bloccata
        </Badge>
      )}
      {entry.reversalOfId && <Badge variant="destructive">Storno</Badge>}
      {entry.reversedById && <Badge variant="destructive">Stornata</Badge>}
    </div>
  );
}

function EntryLines({ entry }: { entry: JournalEntryResponseDto }): ReactElement {
  return (
    <div className="mt-3 space-y-1 border-t pt-3">
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 text-xs font-medium text-muted-foreground">
        <span>Conto</span>
        <span className="w-20 text-right sm:w-24">Dare</span>
        <span className="w-20 text-right sm:w-24">Avere</span>
      </div>
      {entry.lines.map((line) => (
        <div key={line.id} className="grid grid-cols-[1fr_auto_auto] gap-x-4 text-sm">
          <span className="truncate">
            <span className="text-muted-foreground">{line.accountCode}</span> {line.accountName}
          </span>
          <span className="w-20 text-right tabular-nums sm:w-24">{line.debit > 0 ? fmt(line.debit) : '—'}</span>
          <span className="w-20 text-right tabular-nums sm:w-24">{line.credit > 0 ? fmt(line.credit) : '—'}</span>
        </div>
      ))}
    </div>
  );
}

function EntryActionButtons({
  entry,
  actions,
}: {
  entry: JournalEntryResponseDto;
  actions: EntryActions;
}): ReactElement {
  return (
    <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
      {!entry.lockedAt && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            actions.onLock(entry);
          }}
        >
          <Lock className="mr-1 h-3.5 w-3.5" />
          Blocca
        </Button>
      )}
      {!entry.reversalOfId && !entry.reversedById && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            actions.onReverse(entry);
          }}
        >
          <Undo2 className="mr-1 h-3.5 w-3.5" />
          Storna
        </Button>
      )}
      {!entry.lockedAt && !entry.reversedById && (
        <Button
          size="sm"
          variant="outline"
          className="text-destructive"
          onClick={() => {
            actions.onDelete(entry);
          }}
        >
          <Trash2 className="mr-1 h-3.5 w-3.5" />
          Elimina
        </Button>
      )}
    </div>
  );
}

export function EntryCard({
  entry,
  actions,
}: {
  entry: JournalEntryResponseDto;
  actions?: EntryActions;
}): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <CardContent className="p-4">
        <button
          type="button"
          className="flex w-full items-start justify-between gap-3 text-left"
          onClick={() => {
            setOpen((v) => !v);
          }}
        >
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium">{entry.description}</p>
            <p className="text-xs text-muted-foreground">
              {fmtDate(entry.date)} · Esercizio {entry.fiscalYear}
            </p>
            <EntryBadges entry={entry} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-sm font-semibold tabular-nums">{fmt(entry.totalDebit)}</span>
            {open ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
        </button>
        {open && <EntryLines entry={entry} />}
        {open && actions && <EntryActionButtons entry={entry} actions={actions} />}
      </CardContent>
    </Card>
  );
}

export function PrimaNotaEmpty(): ReactElement {
  return (
    <EmptyState
      icon={BookOpen}
      title="Nessuna scrittura contabile"
      description="Le scritture in partita doppia compariranno qui man mano che vengono registrate."
    />
  );
}
