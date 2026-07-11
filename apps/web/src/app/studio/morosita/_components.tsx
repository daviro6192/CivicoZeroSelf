import { type ReactElement } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

interface BuildingSummary {
  buildingId: string;
  buildingName: string;
  totalAmount: number;
  delinquentCount: number;
}

export function BuildingDelinquencyChart({ summaries }: { summaries: BuildingSummary[] }): ReactElement {
  const maxAmount = Math.max(...summaries.map((b) => b.totalAmount), 1);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Morosità per Immobile</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {summaries.map((b) => (
            <div key={b.buildingId}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm">{b.buildingName}</span>
                <span className="text-sm font-mono">{fmt(b.totalAmount)}</span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${String((b.totalAmount / maxAmount) * 100)}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground mt-0.5">{b.delinquentCount} morosi</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
