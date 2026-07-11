import { type ReactElement } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuthStepIndicatorProps {
  steps: readonly string[];
  current: number;
}

export function AuthStepIndicator({ steps, current }: AuthStepIndicatorProps): ReactElement {
  return (
    <ol className="flex items-center gap-2">
      {steps.map((label, idx) => {
        const stepNum = idx + 1;
        const done = stepNum < current;
        const active = stepNum === current;
        return (
          <li key={label} className="flex items-center gap-2 flex-1">
            <div
              className={cn(
                'h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-colors',
                done && 'bg-primary text-primary-foreground',
                active && 'bg-primary text-primary-foreground ring-4 ring-primary/15',
                !done && !active && 'bg-muted text-muted-foreground',
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : stepNum}
            </div>
            <span
              className={cn(
                'text-xs font-medium hidden sm:inline',
                active ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {label}
            </span>
            {idx < steps.length - 1 && <div className={cn('flex-1 h-px', done ? 'bg-primary' : 'bg-border')} />}
          </li>
        );
      })}
    </ol>
  );
}
