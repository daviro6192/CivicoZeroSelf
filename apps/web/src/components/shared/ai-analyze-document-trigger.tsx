'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useStudioPlan } from '@/hooks/use-studio-plan';
import { AiAnalyzeDocumentPanel } from './ai-analyze-document-panel';

interface AiAnalyzeDocumentTriggerProps {
  label?: string;
  size?: 'default' | 'sm';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
}

export function AiAnalyzeDocumentTrigger({
  label = 'Analisi AI',
  size = 'default',
  variant = 'outline',
  className,
}: AiAnalyzeDocumentTriggerProps): ReactElement {
  const [open, setOpen] = useState(false);
  const { hasModule, loading } = useStudioPlan();
  const locked = !loading && !hasModule('moduleAi');

  if (locked) {
    return (
      <Link href="/studio/upgrade">
        <Button variant={variant} size={size} className={className}>
          <Lock className="h-4 w-4 mr-2" />
          {label}
        </Button>
      </Link>
    );
  }

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => {
          setOpen(true);
        }}
      >
        <Sparkles className="h-4 w-4 mr-2" />
        {label}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Analisi AI documento
            </SheetTitle>
            <SheetDescription>
              Carica un documento (txt, md, csv, pdf, docx, xls, xlsx, png, jpg, jpeg) per ottenere un riassunto
              automatico generato da AI.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">
            <AiAnalyzeDocumentPanel />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
