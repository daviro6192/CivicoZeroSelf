'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

const PHASES = ['Lettura documento...', 'Analisi contenuto...', 'Generazione risultato...'] as const;

interface AIProcessingProps {
  onComplete?: () => void;
  duration?: number;
  className?: string;
  progress?: number;
  phaseLabel?: string;
}

export function AIProcessing({
  onComplete,
  duration = 3000,
  className,
  progress: externalProgress,
  phaseLabel,
}: AIProcessingProps): ReactElement {
  const [internalProgress, setInternalProgress] = useState(0);
  const isControlled = externalProgress !== undefined;

  const stableOnComplete = useCallback(() => {
    onComplete?.();
  }, [onComplete]);

  useEffect(() => {
    if (isControlled) {
      return undefined;
    }
    const interval = duration / 100;
    const timer = setInterval(() => {
      setInternalProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          stableOnComplete();
          return 100;
        }
        return p + 1;
      });
    }, interval);

    return (): void => {
      clearInterval(timer);
    };
  }, [duration, stableOnComplete, isControlled]);

  const progress = isControlled ? Math.max(0, Math.min(100, externalProgress)) : internalProgress;

  let phase = 2;
  if (progress < 33) {
    phase = 0;
  } else if (progress < 66) {
    phase = 1;
  }
  const phaseText = phaseLabel ?? PHASES[phase];
  const remaining = isControlled ? null : Math.ceil((duration - (progress * duration) / 100) / 1000);

  return (
    <Card className={className}>
      <CardContent className="pt-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary animate-spin" style={{ animationDuration: '3s' }} />
          </div>
          <div>
            <p className="text-sm font-semibold text-primary transition-all duration-150">{phaseText}</p>
            {remaining !== null && <p className="text-xs text-muted-foreground">Tempo stimato: ~{remaining}s</p>}
          </div>
        </div>
        <Progress value={progress} className="h-2" />
      </CardContent>
    </Card>
  );
}
