'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Sparkles, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStudioPlan } from '@/hooks/use-studio-plan';

interface AiBankStatementLinkProps {
  label?: string;
  size?: 'default' | 'sm';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
  buildingId?: string;
}

function buildHref(buildingId?: string): string {
  const base = '/studio/finanze/import-estratto?ai=1';
  return buildingId ? `${base}&buildingId=${encodeURIComponent(buildingId)}` : base;
}

export function AiBankStatementLink({
  label = 'Parse AI estratto',
  size = 'default',
  variant = 'outline',
  className,
  buildingId,
}: AiBankStatementLinkProps): ReactElement {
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
    <Link href={buildHref(buildingId)}>
      <Button variant={variant} size={size} className={className}>
        <Sparkles className="h-4 w-4 mr-2" />
        {label}
      </Button>
    </Link>
  );
}
