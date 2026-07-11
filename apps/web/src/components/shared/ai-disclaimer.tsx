import { type ReactElement } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface AiDisclaimerProps {
  message?: string;
  warnings?: string[];
  className?: string;
}

const DEFAULT_MESSAGE =
  'Risultato generato automaticamente da AI. Verificare sempre i dati prima di utilizzarli. CivicoZero non si assume responsabilità per errori, omissioni o interpretazioni inesatte.';

export function AiDisclaimer({ message, warnings, className }: AiDisclaimerProps): ReactElement {
  return (
    <Card className={className ?? 'border-amber-300/60 bg-amber-50 dark:bg-amber-950/20'}>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 space-y-2">
            <p className="text-sm text-amber-900 dark:text-amber-200">{message ?? DEFAULT_MESSAGE}</p>
            {warnings && warnings.length > 0 ? (
              <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-1 mt-2">
                {warnings.map((w, i) => (
                  <li key={`${String(i)}-${w.slice(0, 20)}`} className="flex items-start gap-2">
                    <Info className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
