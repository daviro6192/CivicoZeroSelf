'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, Download, FileSpreadsheet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { EmptyState } from '@/components/shared/empty-state';
import { api, apiDownload } from '@/lib/api-client';
import type { Modello770ResponseDto } from '@civicozero/shared/dto/finance';
import { fiscalYearOptions } from './cu-section';

function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

const STATE_LABELS: Record<string, string> = {
  to_download: 'Da scaricare',
  downloaded: 'Scaricato',
  paid: 'Pagato',
};

function ProspettoCard({ prospetto }: { prospetto: Modello770ResponseDto }): ReactElement {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          Quadro ST — versamenti ritenute {prospetto.year}
          <Badge variant={prospetto.quadrato ? 'default' : 'destructive'}>
            {prospetto.quadrato ? 'Saldo zero' : `Saldo ${fmtEUR(prospetto.saldo)}`}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="divide-y text-sm">
          {prospetto.righeSt.map((riga, index) => (
            <div
              key={`${riga.codiceTributo}-${String(index)}`}
              className="flex items-center justify-between gap-3 py-1.5"
            >
              <span className="min-w-0 truncate">
                Tributo {riga.codiceTributo} · rif. {String(riga.referenceMonth).padStart(2, '0')}/{riga.referenceYear}
                <span className="block text-xs text-muted-foreground">
                  {riga.paidAt
                    ? `Quietanza del ${new Date(riga.paidAt).toLocaleDateString('it-IT')}`
                    : (STATE_LABELS[riga.state] ?? riga.state)}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">{fmtEUR(riga.amount)}</span>
            </div>
          ))}
          {prospetto.righeSt.length === 0 && (
            <p className="py-2 text-xs text-muted-foreground">Nessun F24 generato per l&apos;anno</p>
          )}
        </div>
        <div className="grid gap-3 border-t pt-3 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Ritenute operate</p>
            <p className="text-sm font-semibold tabular-nums">{fmtEUR(prospetto.totalOperate)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Ritenute versate</p>
            <p className="text-sm font-semibold tabular-nums">{fmtEUR(prospetto.totalVersate)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo</p>
            <p className={`text-sm font-semibold tabular-nums ${prospetto.saldo !== 0 ? 'text-destructive' : ''}`}>
              {fmtEUR(prospetto.saldo)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function Modello770Section({ buildingId }: { buildingId: string }): ReactElement {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [prospetto, setProspetto] = useState<Modello770ResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!buildingId) {
      setProspetto(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setProspetto(await api<Modello770ResponseDto>(`/modello770?buildingId=${buildingId}&year=${year}`));
    } catch {
      setProspetto(null);
    } finally {
      setLoading(false);
    }
  }, [buildingId, year]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[160px]">
          <ComboSelect label="Anno d'imposta" value={year} onChange={setYear} options={fiscalYearOptions()} />
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={!prospetto}
          onClick={() =>
            void apiDownload(`/modello770/export?buildingId=${buildingId}&year=${year}`, `modello770-${year}.txt`)
          }
        >
          <Download className="mr-2 h-4 w-4" />
          Esporta .txt
        </Button>
      </div>
      {loading && (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {!loading && !prospetto && (
        <EmptyState
          icon={FileSpreadsheet}
          title="Prospetto non disponibile"
          description="Il quadro ST viene compilato dagli F24 generati nella tab dedicata."
        />
      )}
      {!loading && prospetto && <ProspettoCard prospetto={prospetto} />}
    </div>
  );
}
