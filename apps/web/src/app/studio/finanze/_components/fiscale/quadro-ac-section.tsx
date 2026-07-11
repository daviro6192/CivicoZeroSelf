'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, Download, FileSearch } from 'lucide-react';
import * as XLSX from '@e965/xlsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { EmptyState } from '@/components/shared/empty-state';
import { api, apiDownload } from '@/lib/api-client';
import type { QuadroAcResponseDto } from '@civicozero/shared/dto/finance';
import { fiscalYearOptions } from './cu-section';

function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

function exportExcel(report: QuadroAcResponseDto): void {
  const rows: (string | number)[][] = [['Condominio', 'Fornitore', 'CF / P.IVA', 'Totale annuo']];
  for (const building of report.buildings) {
    for (const row of building.rows) {
      rows.push([building.buildingName, row.supplierName, row.supplierCf ?? row.supplierPiva ?? '', row.total]);
    }
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), `Quadro AC ${String(report.year)}`);
  XLSX.writeFile(wb, `quadro-ac-${String(report.year)}.xlsx`);
}

// Studio-global scan: the report covers every building of the studio.
export function QuadroAcSection(): ReactElement {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [report, setReport] = useState<QuadroAcResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await api<QuadroAcResponseDto>(`/quadro-ac?year=${year}`));
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[160px]">
          <ComboSelect label="Anno" value={year} onChange={setYear} options={fiscalYearOptions()} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!report || report.buildings.length === 0}
            onClick={() => {
              if (report) {
                exportExcel(report);
              }
            }}
          >
            <Download className="mr-2 h-4 w-4" />
            Excel
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!report || report.buildings.length === 0}
            onClick={() => void apiDownload(`/quadro-ac/pdf?year=${year}`, `quadro-ac-${year}.pdf`)}
          >
            <Download className="mr-2 h-4 w-4" />
            PDF
          </Button>
        </div>
      </div>
      {loading && (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {!loading && (!report || report.buildings.length === 0) && (
        <EmptyState
          icon={FileSearch}
          title="Nessun fornitore sopra soglia"
          description="Il quadro AC elenca i fornitori con acquisti annui oltre 258,23 euro, escluse le utenze e i soggetti a ritenuta."
        />
      )}
      {!loading && report?.buildings.map((building) => <BuildingCard key={building.buildingId} building={building} />)}
    </div>
  );
}

function BuildingCard({ building }: { building: QuadroAcResponseDto['buildings'][number] }): ReactElement {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{building.buildingName}</CardTitle>
      </CardHeader>
      <CardContent className="divide-y">
        {building.rows.map((row) => (
          <div key={row.supplierId} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0 truncate">
              {row.supplierName}
              <span className="block text-xs text-muted-foreground">
                {row.supplierCf ?? row.supplierPiva ?? 'CF mancante'}
              </span>
            </span>
            <span className="shrink-0 tabular-nums">{fmtEUR(row.total)}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
