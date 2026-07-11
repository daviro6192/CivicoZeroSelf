import { type ReactElement } from 'react';
import { CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuorumMeterProps {
  current: number;
  required: number;
  total?: number;
  label?: string;
  className?: string;
  // when false, show only the reached amount without the quorum threshold, colors or "reached" badge
  showStatus?: boolean;
}

function resolveBarColor(showStatus: boolean, reached: boolean, pct: number, requiredPct: number): string {
  if (!showStatus) {
    return 'bg-primary';
  }
  if (reached) {
    return 'bg-emerald-500';
  }
  if (pct > requiredPct * 0.8) {
    return 'bg-amber-500';
  }
  return 'bg-muted-foreground/30';
}

export function QuorumMeter({
  current,
  required,
  total = 1000,
  label = 'Quorum',
  className,
  showStatus = true,
}: QuorumMeterProps): ReactElement {
  const pct = (current / total) * 100;
  const reached = current >= required;
  const requiredPct = (required / total) * 100;
  const barColor = resolveBarColor(showStatus, reached, pct, requiredPct);

  return (
    <div className={cn('bg-background rounded-2xl border p-4 sm:p-6', className)}>
      <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
        <span className="text-sm font-semibold">{label}</span>
        {showStatus && reached && (
          <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
            <CheckCircle className="h-4 w-4 shrink-0" />
            Quorum raggiunto!
          </span>
        )}
      </div>

      <div className="flex items-baseline gap-2 flex-wrap mb-4">
        <span className="text-3xl font-bold">{current}</span>
        <span className="text-lg text-muted-foreground">/ {total}</span>
        <span className="text-sm text-muted-foreground ml-1">millesimi</span>
      </div>

      <div className="relative">
        <div className="w-full h-4 bg-muted rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-500', barColor)}
            style={{ width: `${String(Math.min(100, pct))}%` }}
          />
        </div>
        {showStatus && (
          <div
            className="absolute top-0 h-4 border-r-2 border-dashed border-muted-foreground"
            style={{ left: `${String(requiredPct)}%` }}
          />
        )}
      </div>

      <div className="relative mt-2 text-xs text-muted-foreground">
        <span className="absolute left-0">0</span>
        {showStatus && (
          <span
            className="absolute font-mono -translate-x-1/2"
            style={{ left: `${String(requiredPct)}%` }}
            title="Quorum richiesto"
          >
            {required}
          </span>
        )}
        <span className="absolute right-0">{total}</span>
        <span className="invisible">.</span>
      </div>
    </div>
  );
}
