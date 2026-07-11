'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { FileText } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';

import type { BalanceSheetResponseDto, BalanceSheetLineDto } from '@civicozero/shared/dto/finance';
import type { PaginatedResponseDto } from '@civicozero/shared/dto/pagination';

function fmtAmount(n: number): string {
  return `€ ${n.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`;
}

const PREVENTIVO_COLUMNS: DataListColumn<BalanceSheetLineDto>[] = [
  { header: 'Categoria', cell: (l) => <span className="font-medium">{l.category}</span> },
  { header: 'Importo Previsto', cell: (l) => <span className="font-mono">{fmtAmount(l.amount)}</span> },
  { header: 'Note', cell: (l) => <span className="text-muted-foreground">{l.notes ?? ''}</span> },
];

export default function PreventiviPage(): ReactElement {
  const [sheets, setSheets] = useState<BalanceSheetResponseDto[]>([]);
  const [year, setYear] = useState('2026');

  const load = useCallback(async () => {
    try {
      const res = await api<PaginatedResponseDto<BalanceSheetResponseDto>>('/balance-sheets/condomino?type=preventivo');
      setSheets(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const current = sheets.find((s) => s.year === parseInt(year));
  const lines = current?.lines ?? [];
  const total = lines.reduce((sum, l) => sum + l.amount, 0);

  const yearOptions = sheets.map((s) => ({
    value: String(s.year),
    label: `Preventivo ${String(s.year)}`,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Bilanci"
        description="Bilancio preventivo del tuo condominio"
        actions={
          yearOptions.length > 0 ? (
            <ComboSelect
              value={year}
              onChange={setYear}
              options={yearOptions}
              placeholder="Anno"
              className="w-[200px]"
            />
          ) : undefined
        }
      />

      {!current ? (
        <EmptyState icon={FileText} title="Nessun preventivo" description="Non sono presenti bilanci preventivi." />
      ) : (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold mb-4">Dettaglio Voci di Spesa</h2>
          <DataList
            data={lines}
            columns={PREVENTIVO_COLUMNS}
            renderMobile={(l) => (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{l.category}</span>
                  <span className="text-sm font-mono">{fmtAmount(l.amount)}</span>
                </div>
                {l.notes && <p className="text-xs text-muted-foreground">{l.notes}</p>}
              </div>
            )}
            rowKey={(l) => l.id}
          />
          <div className="flex items-center justify-between pt-3 border-t font-bold">
            <span>Totale</span>
            <span className="font-mono">{fmtAmount(total)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
