'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Lock, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { AiDisclaimer } from '@/components/shared/ai-disclaimer';
import { AIProcessing } from '@/components/shared/ai-processing';
import { AIResultCard } from '@/components/shared/ai-result-card';
import { useStudioPlan } from '@/hooks/use-studio-plan';
import { useAiSummary, type AiSummaryKind, type UseAiSummary } from '@/hooks/use-ai-summary';

interface AiBalanceSummaryTriggerProps {
  buildingId: string;
  balanceSheetId: string | null;
  kind: AiSummaryKind;
  label?: string;
  size?: 'default' | 'sm';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
}

const TITLES: Record<AiSummaryKind, string> = {
  consuntivo: 'Sintesi AI consuntivo',
  preventivo: 'Sintesi AI preventivo',
};

const RESULT_LABELS: Record<AiSummaryKind, string> = {
  consuntivo: 'Sintesi consuntivo',
  preventivo: 'Sintesi preventivo',
};

function LockedTrigger({
  label,
  variant,
  size,
  className,
}: {
  label: string;
  variant: 'default' | 'outline' | 'ghost';
  size: 'default' | 'sm';
  className?: string;
}): ReactElement {
  return (
    <Link href="/studio/upgrade">
      <Button variant={variant} size={size} className={className}>
        <Lock className="h-4 w-4 mr-2" />
        {label}
      </Button>
    </Link>
  );
}

function CompletedView({
  summary,
  kind,
  onRegenerate,
}: {
  summary: UseAiSummary;
  kind: AiSummaryKind;
  onRegenerate: () => void;
}): ReactElement | null {
  if (summary.status !== 'completed' || !summary.result) {
    return null;
  }
  return (
    <>
      <AiDisclaimer message={summary.result.disclaimer} warnings={summary.result.warnings} />
      <AIResultCard title={RESULT_LABELS[kind]} confidence={100}>
        <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-sans">{summary.result.content}</pre>
      </AIResultCard>
      <div className="flex justify-end">
        <Button variant="outline" onClick={onRegenerate}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Rigenera
        </Button>
      </div>
    </>
  );
}

function FailedView({ summary, onRetry }: { summary: UseAiSummary; onRetry: () => void }): ReactElement | null {
  if (summary.status !== 'failed' && summary.status !== 'dead') {
    return null;
  }
  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertCircle className="h-5 w-5" />
          Generazione fallita
        </CardTitle>
        <CardDescription>{summary.error ?? 'Errore sconosciuto'}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={onRetry}>Riprova</Button>
      </CardContent>
    </Card>
  );
}

function SheetBody({
  summary,
  kind,
  onRegenerate,
}: {
  summary: UseAiSummary;
  kind: AiSummaryKind;
  onRegenerate: () => void;
}): ReactElement {
  const isWorking = summary.status === 'queued' || summary.status === 'processing';
  return (
    <div className="mt-6 space-y-4">
      {isWorking ? (
        <AIProcessing progress={summary.progress} phaseLabel={summary.step ?? 'Generazione in corso...'} />
      ) : null}
      <CompletedView summary={summary} kind={kind} onRegenerate={onRegenerate} />
      <FailedView summary={summary} onRetry={onRegenerate} />
    </div>
  );
}

export function AiBalanceSummaryTrigger({
  buildingId,
  balanceSheetId,
  kind,
  label = 'Sintesi AI',
  size = 'default',
  variant = 'outline',
  className,
}: AiBalanceSummaryTriggerProps): ReactElement {
  const [open, setOpen] = useState(false);
  const { hasModule, loading } = useStudioPlan();
  const summary = useAiSummary(kind);

  if (!loading && !hasModule('moduleAi')) {
    return <LockedTrigger label={label} variant={variant} size={size} className={className} />;
  }

  const noSheet = !balanceSheetId;
  const handleOpen = (): void => {
    if (!balanceSheetId) {
      return;
    }
    summary.reset();
    setOpen(true);
    void summary.start({ buildingId, balanceSheetId });
  };

  const handleRegenerate = (): void => {
    if (!balanceSheetId) {
      return;
    }
    void summary.start({ buildingId, balanceSheetId, force: true });
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={handleOpen}
        disabled={noSheet}
        title={noSheet ? `Carica prima il bilancio ${kind} dell'anno` : undefined}
      >
        <Sparkles className="h-4 w-4 mr-2" />
        {label}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              {TITLES[kind]}
            </SheetTitle>
            <SheetDescription>
              Sintesi automatica delle voci principali del bilancio. Visibile anche al condomino nel portale.
            </SheetDescription>
          </SheetHeader>
          <SheetBody summary={summary} kind={kind} onRegenerate={handleRegenerate} />
        </SheetContent>
      </Sheet>
    </>
  );
}
