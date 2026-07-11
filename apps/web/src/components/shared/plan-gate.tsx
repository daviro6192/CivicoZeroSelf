'use client';

import { type ReactElement, type ReactNode } from 'react';
import Link from 'next/link';
import { Lock, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStudioPlan, type PlanModule } from '@/hooks/use-studio-plan';

interface PlanGateProps {
  children: ReactNode;
  feature?: string;
  module?: PlanModule;
}

export function PlanGate({
  children,
  feature = 'questa funzionalità',
  module: planModule,
}: PlanGateProps): ReactElement {
  const { plan, loading, hasModule } = useStudioPlan();

  if (planModule === undefined) {
    return <>{children}</>;
  }

  if (loading && !plan) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (hasModule(planModule)) {
    return <>{children}</>;
  }

  return (
    <div className="relative overflow-hidden rounded-2xl min-h-[300px]">
      <div
        className="filter blur-[3px] pointer-events-none select-none max-h-[500px] overflow-hidden"
        aria-hidden="true"
      >
        {children}
      </div>
      <PlanGateOverlay feature={feature} />
    </div>
  );
}

function PlanGateOverlay({ feature }: { feature: string }): ReactElement {
  return (
    <div className="absolute inset-0 bg-gradient-to-b from-white/40 via-white/70 to-white/95 flex items-center justify-center z-10">
      <div className="text-center max-w-sm p-8">
        <div className="h-14 w-14 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
          <Sparkles className="h-7 w-7 text-primary-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Funzionalità Pro</h3>
        <p className="text-sm text-gray-500 mb-6">
          Passa al piano Pro per accedere a {feature} e sbloccare tutte le funzionalità avanzate.
        </p>
        <Button asChild>
          <Link href="/studio/upgrade">
            <Lock className="h-4 w-4 mr-2" />
            Passa a Pro
          </Link>
        </Button>
      </div>
    </div>
  );
}
