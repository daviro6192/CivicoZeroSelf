'use client';

import { type ReactElement, useState } from 'react';
import { AlertCircle, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/shared/file-upload';
import { AIProcessing } from '@/components/shared/ai-processing';
import { AIResultCard } from '@/components/shared/ai-result-card';
import { AiDisclaimer } from '@/components/shared/ai-disclaimer';
import { useAiAnalyze } from '@/hooks/use-ai-analyze';
import { useAiUsage } from '@/hooks/use-ai-usage';

const ACCEPT = '.txt,.md,.csv,.pdf,.docx,.xls,.xlsx,.png,.jpg,.jpeg';

interface AnalyzerView {
  status: string;
  progress: number;
  step: string | null;
  result: { content: string; disclaimer?: string; warnings?: string[] } | null;
  error: string | null;
  reset: () => void;
}

function ResultView({ analyzer }: { analyzer: AnalyzerView }): ReactElement | null {
  if (analyzer.status !== 'completed' || !analyzer.result) {
    return null;
  }
  return (
    <>
      <AiDisclaimer message={analyzer.result.disclaimer} warnings={analyzer.result.warnings} />
      <AIResultCard title="Analisi documento" confidence={100}>
        <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-sans">{analyzer.result.content}</pre>
      </AIResultCard>
      <div className="flex justify-end">
        <Button onClick={analyzer.reset}>Analizza un altro</Button>
      </div>
    </>
  );
}

function FailedView({ analyzer }: { analyzer: AnalyzerView }): ReactElement | null {
  if (analyzer.status !== 'failed' && analyzer.status !== 'dead') {
    return null;
  }
  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertCircle className="h-5 w-5" />
          Analisi fallita
        </CardTitle>
        <CardDescription>{analyzer.error ?? 'Errore sconosciuto'}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={analyzer.reset}>Riprova</Button>
      </CardContent>
    </Card>
  );
}

function IdleView({
  uploadError,
  onFiles,
}: {
  uploadError: string | null;
  onFiles: (files: File[]) => void;
}): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        <FileUpload accept={ACCEPT} onUpload={onFiles} />
        {uploadError ? (
          <p className="mt-3 text-sm text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            {uploadError}
          </p>
        ) : null}
        <p className="mt-3 text-xs text-muted-foreground">
          Formati supportati: txt, md, csv, pdf, docx, xls, xlsx, png, jpg, jpeg. Il formato .doc non è supportato
          (convertire in .docx).
        </p>
      </CardContent>
    </Card>
  );
}

export function AiAnalyzeDocumentPanel(): ReactElement {
  const analyzer = useAiAnalyze();
  const aiUsage = useAiUsage();
  const [uploadError, setUploadError] = useState<string | null>(null);

  const docQuota = aiUsage.data?.operations.find((o) => o.operationType === 'document_analysis');

  const handleFiles = (files: File[]): void => {
    setUploadError(null);
    const file = files[0];
    if (!file) {
      return;
    }
    if (/\.doc$/i.test(file.name)) {
      setUploadError('Il formato .doc non è supportato. Convertire in .docx e riprovare.');
      return;
    }
    void analyzer.start(file);
  };

  const handleReset = (): void => {
    analyzer.reset();
    setUploadError(null);
    void aiUsage.refresh();
  };

  const view: AnalyzerView = {
    status: analyzer.status,
    progress: analyzer.progress,
    step: analyzer.step,
    result: analyzer.result,
    error: analyzer.error,
    reset: handleReset,
  };

  const isWorking = analyzer.status === 'queued' || analyzer.status === 'processing';

  return (
    <div className="space-y-4">
      {docQuota ? <QuotaBadge used={docQuota.used} limit={docQuota.limit} remaining={docQuota.remaining} /> : null}
      {isWorking ? (
        <AIProcessing progress={analyzer.progress} phaseLabel={analyzer.step ?? 'Analisi in corso...'} />
      ) : null}
      <ResultView analyzer={view} />
      <FailedView analyzer={view} />
      {analyzer.status === 'idle' ? <IdleView uploadError={uploadError} onFiles={handleFiles} /> : null}
    </div>
  );
}

function QuotaBadge({ used, limit, remaining }: { used: number; limit: number; remaining: number }): ReactElement {
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Sparkles className="h-3.5 w-3.5 text-primary" />
      <span>
        Quota analisi documenti: {used} / {limit} utilizzate
      </span>
      {remaining === 0 ? <span className="text-destructive font-medium">(esaurita)</span> : null}
    </div>
  );
}
