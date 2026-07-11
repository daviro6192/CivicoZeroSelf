'use client';

import { type ReactElement } from 'react';
import { Plus, X, ReceiptText, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { ComboSelect } from '@/components/ui/combo-select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { StatusBadge } from '@/components/shared/status-badge';
import type { CreditNoteResponseDto } from '@civicozero/shared/dto/finance';

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);

export const TYPE_OPTIONS = [
  { value: '', label: 'Tutti' },
  { value: 'refund', label: 'Rimborso' },
  { value: 'adjustment', label: 'Conguaglio' },
  { value: 'correction', label: 'Correzione' },
];

export function typeLabel(type: string): string {
  return TYPE_OPTIONS.find((t) => t.value === type)?.label ?? type;
}

export interface CondominoOption {
  id: string;
  firstName: string;
  lastName: string;
}

export interface Filters {
  type: string;
  condominoId: string;
  includeVoided: boolean;
}

export function FiltersBar({
  filters,
  onChange,
  condomini,
  onCreate,
  disableCreate,
}: {
  filters: Filters;
  onChange: (next: Filters) => void;
  condomini: CondominoOption[];
  onCreate: () => void;
  disableCreate: boolean;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="flex flex-wrap items-end gap-3 w-full sm:w-auto">
        <ComboSelect
          label="Tipo"
          value={filters.type}
          onChange={(v) => {
            onChange({ ...filters, type: v });
          }}
          options={TYPE_OPTIONS}
          className="w-full sm:w-48"
        />
        <ComboSelect
          label="Condomino"
          value={filters.condominoId}
          onChange={(v) => {
            onChange({ ...filters, condominoId: v });
          }}
          options={[
            { value: '', label: 'Tutti' },
            ...condomini.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` })),
          ]}
          searchable
          className="w-full sm:w-48"
        />
        <label className="flex items-center gap-2 text-sm pb-2">
          <Checkbox
            checked={filters.includeVoided}
            onCheckedChange={(v) => {
              onChange({ ...filters, includeVoided: v === true });
            }}
          />
          Mostra annullate
        </label>
      </div>
      <Button onClick={onCreate} disabled={disableCreate} className="w-full sm:w-auto">
        <Plus className="h-4 w-4 mr-2" />
        <span className="sm:hidden">Nuova</span>
        <span className="hidden sm:inline">Nuova nota di credito</span>
      </Button>
    </div>
  );
}

function buildNotesColumns(onVoid: (n: CreditNoteResponseDto) => void): DataListColumn<CreditNoteResponseDto>[] {
  return [
    { header: 'Data', cell: (n) => new Date(n.createdAt).toLocaleDateString('it-IT') },
    { header: 'Unità', cell: (n) => n.unitNumber ?? 'Condominio' },
    { header: 'Descrizione', cell: (n) => <span className="max-w-xs truncate inline-block">{n.description}</span> },
    { header: 'Tipo', cell: (n) => typeLabel(n.type) },
    {
      header: 'Importo',
      cell: (n) => <span className="font-mono">{fmt(n.amount)}</span>,
      className: 'text-right',
      headerClassName: 'text-right',
    },
    { header: 'Stato', cell: (n) => <StatusBadge status={n.voidedAt ? 'annullata' : 'attiva'} /> },
    {
      header: '',
      cell: (n) =>
        !n.voidedAt && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              onVoid(n);
            }}
            title="Annulla"
          >
            <X className="h-4 w-4" />
          </Button>
        ),
      className: 'w-20',
    },
  ];
}

function NotesMobileCard({
  n,
  onVoid,
}: {
  n: CreditNoteResponseDto;
  onVoid: (n: CreditNoteResponseDto) => void;
}): ReactElement {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{n.unitNumber ? `Unità ${n.unitNumber}` : 'Condominio'}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(n.createdAt).toLocaleDateString('it-IT')} - {typeLabel(n.type)}
          </p>
        </div>
        <span className="font-mono text-sm shrink-0">{fmt(n.amount)}</span>
      </div>
      {n.description && <p className="text-xs text-muted-foreground line-clamp-2">{n.description}</p>}
      <div className="flex items-center justify-between pt-1">
        <StatusBadge status={n.voidedAt ? 'annullata' : 'attiva'} />
        {!n.voidedAt && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              onVoid(n);
            }}
            title="Annulla"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

export function NotesTable({
  notes,
  onVoid,
}: {
  notes: CreditNoteResponseDto[];
  onVoid: (n: CreditNoteResponseDto) => void;
}): ReactElement {
  return (
    <DataList
      data={notes}
      columns={buildNotesColumns(onVoid)}
      renderMobile={(n) => <NotesMobileCard n={n} onVoid={onVoid} />}
      rowKey={(n) => n.id}
    />
  );
}

export function EmptyState(): ReactElement {
  return (
    <Card>
      <CardContent className="py-12 flex flex-col items-center gap-3">
        <ReceiptText className="h-10 w-10 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Nessuna nota di credito</p>
      </CardContent>
    </Card>
  );
}

export function ListBody({
  loading,
  notes,
  onVoid,
}: {
  loading: boolean;
  notes: CreditNoteResponseDto[];
  onVoid: (n: CreditNoteResponseDto) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (notes.length === 0) {
    return <EmptyState />;
  }
  return <NotesTable notes={notes} onVoid={onVoid} />;
}
