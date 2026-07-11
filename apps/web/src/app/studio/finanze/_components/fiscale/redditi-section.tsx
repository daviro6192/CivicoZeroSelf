'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Mail, Download, Coins } from 'lucide-react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { EmptyState } from '@/components/shared/empty-state';
import { api, apiDownload } from '@/lib/api-client';
import type { CondominialIncomeResponseDto, CondominialIncomeShareDto } from '@civicozero/shared/dto/finance';
import { fiscalYearOptions } from './cu-section';
import { fmtEUR } from './detrazioni-views';

function useRedditi(
  buildingId: string,
  year: string,
): { summary: CondominialIncomeResponseDto | null; loading: boolean; reload: () => Promise<void> } {
  const [summary, setSummary] = useState<CondominialIncomeResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!buildingId) {
      setSummary(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setSummary(
        await api<CondominialIncomeResponseDto>(`/condominial-income/summary?buildingId=${buildingId}&year=${year}`),
      );
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId, year]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { summary, loading, reload };
}

function ShareRow({ share, onPdf }: { share: CondominialIncomeShareDto; onPdf: () => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
      <span className="min-w-0 flex-1">
        {share.unitNumber} · {share.condominoName || 'Senza condomino'}
        <span className="block text-xs text-muted-foreground">
          {share.millesimi.toLocaleString('it-IT')} millesimi
          {share.condominoName && !share.hasEmail ? ' · email mancante' : ''}
        </span>
      </span>
      <span className="flex items-center gap-2">
        <span className="font-medium">{fmtEUR(share.quota)}</span>
        {share.taxable ? <Badge variant="default">Imponibile</Badge> : <Badge variant="outline">Esente</Badge>}
        <Button size="sm" variant="outline" disabled={!share.condominoName} onClick={onPdf}>
          <Download className="mr-2 h-4 w-4" />
          PDF
        </Button>
      </span>
    </div>
  );
}

function TotalCard({ summary }: { summary: CondominialIncomeResponseDto }): ReactElement {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">Redditi parti comuni {summary.year}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        <p className="text-2xl font-semibold">{fmtEUR(summary.totalIncome)}</p>
        <p className="text-xs text-muted-foreground">
          Dal conto {summary.accountCode} · soglia esenzione {fmtEUR(summary.exemptionThreshold)} per condomino
        </p>
      </CardContent>
    </Card>
  );
}

function useSendLetters(buildingId: string, year: string): { sending: boolean; send: () => Promise<void> } {
  const [sending, setSending] = useState(false);

  const send = async (): Promise<void> => {
    setSending(true);
    try {
      const result = await api<{ sent: number; skipped: number }>('/condominial-income/send', {
        method: 'POST',
        body: JSON.stringify({ buildingId, year: Number(year) }),
      });
      toast.success(`Inviate ${String(result.sent)} lettere (${String(result.skipped)} saltate)`);
    } catch {
    } finally {
      setSending(false);
    }
  };

  return { sending, send };
}

function RedditiContent({
  summary,
  buildingId,
  year,
}: {
  summary: CondominialIncomeResponseDto;
  buildingId: string;
  year: string;
}): ReactElement {
  if (summary.totalIncome === 0) {
    return (
      <EmptyState
        icon={Coins}
        title="Nessun reddito registrato"
        description={`Registra gli incassi da parti comuni (affitti, antenne) sul conto ${summary.accountCode} in riconciliazione o in prima nota.`}
      />
    );
  }
  return (
    <>
      <TotalCard summary={summary} />
      <Card>
        <CardContent className="divide-y p-4">
          {summary.shares.map((share) => (
            <ShareRow
              key={share.unitId}
              share={share}
              onPdf={() =>
                void apiDownload(
                  `/condominial-income/letter?buildingId=${buildingId}&year=${year}&unitId=${share.unitId}`,
                  `redditi-${year}-${share.unitNumber}.pdf`,
                )
              }
            />
          ))}
        </CardContent>
      </Card>
    </>
  );
}

function SendConfirmDialog({
  open,
  year,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  year: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}): ReactElement {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Inviare le lettere di certificazione?</AlertDialogTitle>
          <AlertDialogDescription>
            Ogni condomino con email ricevera la certificazione {year} della propria quota dei redditi delle parti
            comuni in PDF.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annulla</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Invia</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function RedditiSection({ buildingId }: { buildingId: string }): ReactElement {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const { summary, loading } = useRedditi(buildingId, year);
  const { sending, send } = useSendLetters(buildingId, year);
  const [confirmSend, setConfirmSend] = useState(false);
  const canSend = Boolean(summary && summary.totalIncome > 0 && summary.shares.some((share) => share.hasEmail));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[160px]">
          <ComboSelect label="Anno d'imposta" value={year} onChange={setYear} options={fiscalYearOptions()} />
        </div>
        <Button
          size="sm"
          disabled={sending || !canSend}
          onClick={() => {
            setConfirmSend(true);
          }}
        >
          <Mail className="mr-2 h-4 w-4" />
          Invia lettere via email
        </Button>
      </div>
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        summary && <RedditiContent summary={summary} buildingId={buildingId} year={year} />
      )}
      <SendConfirmDialog open={confirmSend} year={year} onOpenChange={setConfirmSend} onConfirm={() => void send()} />
    </div>
  );
}
