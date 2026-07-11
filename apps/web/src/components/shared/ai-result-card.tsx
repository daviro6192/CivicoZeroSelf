import { type ReactElement, type ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface AIResultCardProps {
  title?: string;
  confidence?: number;
  children: ReactNode;
  className?: string;
}

export function AIResultCard({
  title = 'Analisi AI',
  confidence,
  children,
  className,
}: AIResultCardProps): ReactElement {
  return (
    <Card className={cn('border-primary/20 bg-primary/[0.02]', className)}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary">{title}</span>
          </div>
          <Badge variant="secondary" className="text-xs">
            AI
          </Badge>
        </div>

        {children}

        {confidence !== undefined && (
          <div className="mt-3 pt-3 border-t border-primary/10">
            <span className="text-xs text-muted-foreground">
              Confidenza: <span className="font-mono font-medium text-primary">{confidence}%</span>
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
