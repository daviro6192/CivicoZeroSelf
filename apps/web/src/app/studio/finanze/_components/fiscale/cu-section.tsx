'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, RefreshCw, Download, Mail, FileBadge } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { EmptyState } from '@/components/shared/empty-state';
import { api, apiDownload } from '@/lib/api-client';
import type { CuCertificationDto } from '@civicozero/shared/dto/finance';

function fmtEUR(n: number): string {
  return n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

export function fiscalYearOptions(): { value: string; label: string }[] {
  const current = new Date().getFullYear();
  const years: { value: string; label: string }[] = [];
  for (let y = current; y >= current - 5; y--) {
    years.push({ value: String(y), label: String(y) });
  }
  return years;
}

function useCu(
  buildingId: string,
  year: string,
): { rows: CuCertificationDto[]; loading: boolean; reload: () => Promise<void> } {
  const [rows, setRows] = useState<CuCertificationDto[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!buildingId) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setRows(await api<CuCertificationDto[]>(`/cu?buildingId=${buildingId}&year=${year}`));
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId, year]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { rows, loading, reload };
}

function CuRow({ cu, onPdf }: { cu: CuCertificationDto; onPdf: () => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
      <span className="min-w-0 flex-1 truncate">
        {cu.supplierName}
        <span className="block text-xs text-muted-foreground">
          {cu.supplierCf ?? cu.supplierPiva ?? 'CF mancante'} · lordo {fmtEUR(cu.grossAmount)} · ritenute{' '}
          {fmtEUR(cu.withholdingAmount)}
        </span>
      </span>
      <span className="flex items-center gap-2">
        {cu.sentAt ? (
          <Badge variant="default">Inviata il {new Date(cu.sentAt).toLocaleDateString('it-IT')}</Badge>
        ) : (
          <Badge variant="outline">Da inviare</Badge>
        )}
        <Button size="sm" variant="outline" onClick={onPdf}>
          <Download className="mr-2 h-4 w-4" />
          PDF
        </Button>
      </span>
    </div>
  );
}

function CuList({ loading, rows, year }: { loading: boolean; rows: CuCertificationDto[]; year: string }): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={FileBadge}
        title="Nessuna certificazione"
        description="Genera le CU dell'anno: vengono calcolate dalle ritenute registrate in contabilita."
      />
    );
  }
  return (
    <Card>
      <CardContent className="divide-y p-4">
        {rows.map((cu) => (
          <CuRow
            key={cu.id}
            cu={cu}
            onPdf={() => void apiDownload(`/cu/${cu.id}/pdf`, `cu-${year}-${cu.supplierName}.pdf`)}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function useCuActions(
  buildingId: string,
  year: string,
  reload: () => Promise<void>,
): { working: boolean; generate: () => Promise<void>; send: () => Promise<void> } {
  const [working, setWorking] = useState(false);

  const generate = async (): Promise<void> => {
    setWorking(true);
    try {
      await api('/cu/generate', { method: 'POST', body: JSON.stringify({ buildingId, year: Number(year) }) });
      toast.success('Certificazioni aggiornate');
      await reload();
    } catch {
    } finally {
      setWorking(false);
    }
  };

  const send = async (): Promise<void> => {
    setWorking(true);
    try {
      const result = await api<{ sent: number; skipped: number }>('/cu/send', {
        method: 'POST',
        body: JSON.stringify({ buildingId, year: Number(year) }),
      });
      toast.success(`Inviate ${String(result.sent)} certificazioni (${String(result.skipped)} saltate)`);
      await reload();
    } catch {
    } finally {
      setWorking(false);
    }
  };

  return { working, generate, send };
}

export function CuSection({ buildingId }: { buildingId: string }): ReactElement {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const { rows, loading, reload } = useCu(buildingId, year);
  const { working, generate, send } = useCuActions(buildingId, year, reload);
  const [confirmSend, setConfirmSend] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[160px]">
          <ComboSelect label="Anno d'imposta" value={year} onChange={setYear} options={fiscalYearOptions()} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={working} onClick={() => void generate()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Genera / aggiorna
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={rows.length === 0}
            onClick={() => void apiDownload(`/cu/export?buildingId=${buildingId}&year=${year}`, `cu-${year}.cu`)}
          >
            <Download className="mr-2 h-4 w-4" />
            Esporta .cu
          </Button>
          <Button
            size="sm"
            disabled={working || rows.every((row) => row.sentAt ?? !row.supplierEmail)}
            onClick={() => {
              setConfirmSend(true);
            }}
          >
            <Mail className="mr-2 h-4 w-4" />
            Invia via email
          </Button>
        </div>
      </div>
      <CuList loading={loading} rows={rows} year={year} />
      <AlertDialog open={confirmSend} onOpenChange={setConfirmSend}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Inviare le certificazioni via email?</AlertDialogTitle>
            <AlertDialogDescription>
              Ogni fornitore con email ricevera la propria CU {year} in PDF. Le certificazioni gia inviate vengono
              saltate.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction onClick={() => void send()}>Invia</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
