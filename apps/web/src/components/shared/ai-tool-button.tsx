'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Sparkles, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useStudioPlan } from '@/hooks/use-studio-plan';

interface AiToolButtonProps {
  label: string;
  issueNumber: number;
  size?: 'default' | 'sm';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
}

export function AiToolButton({
  label,
  issueNumber,
  size = 'default',
  variant = 'outline',
  className,
}: AiToolButtonProps): ReactElement {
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

  const handleClick = (): void => {
    toast.info(`${label}: funzionalità in arrivo`, {
      description: `Tracciamento su issue #${String(issueNumber)} (milestone fase-ai). Quando il backend sarà pronto, questo bottone verrà collegato.`,
      duration: 6000,
    });
  };

  return (
    <Button variant={variant} size={size} className={className} onClick={handleClick}>
      <Sparkles className="h-4 w-4 mr-2" />
      {label}
    </Button>
  );
}
