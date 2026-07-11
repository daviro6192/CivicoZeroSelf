'use client';

import { type ReactElement, useCallback, useState } from 'react';
import { Loader2, Sparkles, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import type { DocumentResponseDto, AiJobResponseDto } from '@civicozero/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AiDisclaimer } from '@/components/shared/ai-disclaimer';
import { MarkdownRender } from '@/components/shared/markdown-render';
import { api } from '@/lib/api-client';

const POLL_INTERVAL_MS = 1500;
const MAX_POLLS = 60;
const TERMINAL = new Set(['completed', 'failed', 'dead']);

async function pollUntilDone(jobId: string): Promise<string> {
  let status = 'queued';
  let attempts = 0;
  while (!TERMINAL.has(status) && attempts < MAX_POLLS) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const polled = await api<AiJobResponseDto>(`/ai/jobs/${jobId}`, { silent: true });
    status = polled.status;
    attempts += 1;
  }
  return status;
}

export function DocumentAiSummaryCard({
  doc,
  onRefreshed,
}: {
  doc: DocumentResponseDto;
  onRefreshed: (d: DocumentResponseDto) => void;
}): ReactElement {
  const [busy, setBusy] = useState(false);

  const trigger = useCallback(async (): Promise<void> => {
    setBusy(true);
    try {
      const job = await api<AiJobResponseDto>(`/documents/${doc.id}/ai-analyze`, { method: 'POST' });
      const status = await pollUntilDone(job.jobId);
      if (status === 'completed') {
        toast.success('Riassunto AI generato');
        const fresh = await api<DocumentResponseDto>(`/documents/${doc.id}`);
        onRefreshed(fresh);
      } else {
        toast.error('Analisi AI fallita');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Errore');
    } finally {
      setBusy(false);
    }
  }, [doc.id, onRefreshed]);

  const onClick = (): void => {
    void trigger();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Riassunto AI
        </CardTitle>
        {doc.aiSummary && (
          <Button variant="ghost" size="sm" onClick={onClick} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Rigenera
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {doc.aiSummary ? (
          <>
            <AiDisclaimer />
            <MarkdownRender source={doc.aiSummary} />
          </>
        ) : (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground mb-4">Nessun riassunto disponibile per questo documento.</p>
            <Button onClick={onClick} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              {busy ? 'Analisi in corso...' : 'Riassunto AI'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
