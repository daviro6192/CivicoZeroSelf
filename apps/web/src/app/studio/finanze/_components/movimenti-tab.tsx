'use client';

import { type ReactElement, useEffect } from 'react';
import Link from 'next/link';
import { Paperclip, Pencil, Trash2, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { Input } from '@/components/ui/input';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { FiltersBar } from '@/components/shared/filters-bar';
import { SearchBar } from '@/components/shared/search-bar';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import type { TransactionResponseDto } from '@civicozero/shared/dto/finance';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}
function fmtDate(d: string): string {
  return new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

const sourceLabels: Record<string, string> = {
  building: 'Condominio',
  studio: 'Studio',
  supplier: 'Fornitore',
  third_party: 'Terzi',
};

interface MovimentiTabProps {
  selectedBuilding: string;
}

interface TransactionFilters extends Record<string, string | undefined> {
  buildingId: string;
  type: string;
  fiscalYear?: string;
  sortBy: string;
  sortOrder: string;
}

function AmountCell({ t }: { t: TransactionResponseDto }): ReactElement {
  const sign = t.type === 'entrata' ? '+' : '-';
  return (
    <span className={cn('font-mono', t.type === 'entrata' ? 'text-emerald-600' : 'text-red-500')}>
      {sign}
      {fmt(t.amount)}
    </span>
  );
}

function ActionsCell({ tId, onDelete }: { tId: string; onDelete?: () => void }): ReactElement {
  return (
    <div className="flex gap-1 justify-end">
      <Link
        href={`/studio/finanze/${tId}/modifica`}
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      </Link>
      {onDelete && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}

function buildColumns(onDelete: (id: string) => void): DataListColumn<TransactionResponseDto>[] {
  return [
    { header: 'Data', cell: (t) => fmtDate(t.date) },
    {
      header: 'Descrizione',
      cell: (t) => (
        <div>
          <p className="text-sm flex items-center gap-1.5">
            {t.description}
            {t.attachmentIds && t.attachmentIds.length > 0 && (
              <Paperclip
                className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                aria-label={`${String(t.attachmentIds.length)} allegati`}
              />
            )}
          </p>
          {t.supplierName && <p className="text-xs text-muted-foreground">{t.supplierName}</p>}
        </div>
      ),
    },
    { header: 'Categoria', cell: (t) => <Badge variant="secondary">{t.category}</Badge> },
    {
      header: 'Esercizio',
      cell: (t) => (t.fiscalYear !== undefined ? <Badge variant="outline">{t.fiscalYear}</Badge> : '—'),
    },
    { header: 'Origine', cell: (t) => <Badge variant="outline">{sourceLabels[t.source] ?? t.source}</Badge> },
    {
      header: 'Importo',
      cell: (t) => <AmountCell t={t} />,
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: '',
      cell: (t) => (
        <ActionsCell
          tId={t.id}
          onDelete={() => {
            onDelete(t.id);
          }}
        />
      ),
    },
  ];
}

function makeRenderMobile(onDelete: (id: string) => void) {
  return function renderMobile(t: TransactionResponseDto): ReactElement {
    return (
      <>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate flex items-center gap-1.5">
              <span className="truncate">{t.description}</span>
              {t.attachmentIds && t.attachmentIds.length > 0 && (
                <Paperclip className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              )}
            </p>
            {t.supplierName && <p className="text-xs text-muted-foreground truncate">{t.supplierName}</p>}
          </div>
          <AmountCell t={t} />
        </div>
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <Badge variant="secondary">{t.category}</Badge>
          {t.fiscalYear !== undefined && <Badge variant="outline">Es. {t.fiscalYear}</Badge>}
          <Badge variant="outline">{sourceLabels[t.source] ?? t.source}</Badge>
          <span className="text-xs text-muted-foreground">{fmtDate(t.date)}</span>
        </div>
        <ActionsCell
          tId={t.id}
          onDelete={() => {
            onDelete(t.id);
          }}
        />
      </>
    );
  };
}

async function deleteTx(id: string, onDeleted?: () => void): Promise<void> {
  if (!confirm('Sei sicuro di voler eliminare questa transazione?')) {
    return;
  }
  try {
    await api(`/transactions/${id}`, { method: 'DELETE' });
    toast.success('Transazione eliminata');
    onDeleted?.();
  } catch {}
}

function MovimentiFilters({
  search,
  onSearch,
  type,
  onType,
  fiscalYear,
  onFiscalYear,
}: {
  search: string;
  onSearch: (v: string) => void;
  type: string;
  onType: (v: string) => void;
  fiscalYear: string;
  onFiscalYear: (v: string) => void;
}): ReactElement {
  return (
    <FiltersBar
      search={<SearchBar value={search} onChange={onSearch} placeholder="Cerca movimento..." />}
      filters={
        <>
          <ComboSelect
            value={type}
            onChange={onType}
            options={[
              { value: 'all', label: 'Tutti' },
              { value: 'entrata', label: 'Entrata' },
              { value: 'uscita', label: 'Uscita' },
            ]}
            placeholder="Tipo"
            className="shrink-0 w-[140px]"
          />
          <Input
            type="number"
            value={fiscalYear}
            onChange={(e) => {
              onFiscalYear(e.target.value);
            }}
            placeholder="Anno"
            className="shrink-0 w-[140px]"
            min={1900}
            max={3000}
          />
        </>
      }
    />
  );
}

export function MovimentiTab({ selectedBuilding }: MovimentiTabProps): ReactElement {
  const {
    data: transactions,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    search,
    filters,
    setSearch,
    setFilter,
    setPage,
    reload,
  } = usePaginatedQuery<TransactionResponseDto, TransactionFilters>({
    endpoint: '/transactions',
    initialFilters: { buildingId: selectedBuilding, type: 'all', sortBy: 'date', sortOrder: 'desc' },
    errorMessage: 'Errore nel caricamento dei movimenti',
  });

  useEffect(() => {
    if (filters.buildingId !== selectedBuilding) {
      setFilter('buildingId', selectedBuilding);
    }
  }, [selectedBuilding, filters.buildingId, setFilter]);

  const handleDelete = (id: string): void => {
    void deleteTx(id, () => {
      void reload();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" asChild className="w-full sm:w-auto">
          <Link href={`/studio/finanze/import-estratto?buildingId=${selectedBuilding}`}>
            <Upload className="h-4 w-4 mr-1.5" />
            Importa estratto conto
          </Link>
        </Button>
      </div>
      <MovimentiFilters
        search={search}
        onSearch={setSearch}
        type={filters.type}
        onType={(v) => {
          setFilter('type', v);
        }}
        fiscalYear={filters.fiscalYear ?? ''}
        onFiscalYear={(v) => {
          setFilter('fiscalYear', v || undefined);
        }}
      />
      <DataList
        data={transactions}
        columns={buildColumns(handleDelete)}
        rowKey={(t) => t.id}
        renderMobile={makeRenderMobile(handleDelete)}
      />
      <PaginationControls
        page={page}
        totalPages={totalPages}
        total={total}
        limit={limit}
        hasNext={hasNext}
        hasPrev={hasPrev}
        onPageChange={setPage}
      />
    </div>
  );
}
