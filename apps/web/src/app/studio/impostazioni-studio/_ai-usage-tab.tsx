'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { api, ApiClientError } from '@/lib/api-client';
import type { AiOperationType } from '@civicozero/shared';

interface AiUsageEntry {
  operationType: AiOperationType;
  used: number;
  limit: number;
  tokensUsed: number;
  remaining: number;
}

interface AiUsageResponse {
  studioId: string;
  month: string;
  operations: AiUsageEntry[];
  totalTokens: number;
  estimatedCost: number;
}

const OPERATION_LABELS: Record<AiOperationType, string> = {
  document_analysis: 'Analisi documenti',
  bank_parsing: 'Parse estratti conto',
  balance_summary: 'Sintesi consuntivo',
  preventivo_summary: 'Sintesi preventivo',
  bulk_import: 'Import bulk condomini',
  balance_import: 'Import bilancio (PDF/foto)',
  entity_extraction: 'Estrazione entita da documento',
};

const MONTHS = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

function formatMonth(ym: string): string {
  const [yearStr = '', monthStr = '1'] = ym.split('-');
  const idx = parseInt(monthStr, 10) - 1;
  return `${MONTHS[idx] ?? monthStr} ${yearStr}`;
}

function percent(used: number, limit: number): number {
  if (limit <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((used / limit) * 100));
}

function OperationRow({ op }: { op: AiUsageEntry }): ReactElement {
  const pct = percent(op.used, op.limit);
  const danger = pct >= 90;
  return (
    <div className="flex flex-col gap-2 border-b border-border last:border-0 py-3">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium">{OPERATION_LABELS[op.operationType]}</span>
        <span className={`text-xs ${danger ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>
          {op.used} / {op.limit} ({op.remaining} rimanenti)
        </span>
      </div>
      <Progress value={pct} className="h-1.5" />
      <span className="text-[11px] text-muted-foreground">{op.tokensUsed.toLocaleString('it-IT')} token consumati</span>
    </div>
  );
}

function UsageContent({ data }: { data: AiUsageResponse }): ReactElement {
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Mese in corso: {formatMonth(data.month)}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-medium">Token totali</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{data.totalTokens.toLocaleString('it-IT')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-medium">Costo stimato</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{data.estimatedCost.toFixed(2)} €</p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Consumo per operazione</CardTitle>
        </CardHeader>
        <CardContent>
          {data.operations.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Nessuna operazione AI eseguita questo mese.
            </p>
          ) : (
            <div>
              {data.operations.map((op) => (
                <OperationRow key={op.operationType} op={op} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

async function loadUsage(
  setData: (d: AiUsageResponse) => void,
  setError: (e: string | null) => void,
  setLoading: (l: boolean) => void,
): Promise<void> {
  try {
    const result = await api<AiUsageResponse>('/studio/ai-usage');
    setData(result);
  } catch (err) {
    setError(err instanceof ApiClientError ? err.message : 'Errore caricamento consumo AI');
  } finally {
    setLoading(false);
  }
}

export function AiUsageTab(): ReactElement {
  const [data, setData] = useState<AiUsageResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadUsage(setData, setError, setLoading);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="flex items-center gap-3 py-4">
          <AlertCircle className="h-5 w-5 text-destructive" />
          <p className="text-sm text-destructive">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return <p className="text-sm text-muted-foreground">Nessun dato disponibile</p>;
  }

  return <UsageContent data={data} />;
}
