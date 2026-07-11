'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Calendar, Wrench, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';

export function AssembliesCard({ items }: { items: AssemblyResponseDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary" />
          Assemblee
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nessuna assemblea</p>
        ) : (
          <div className="space-y-3">
            {items.map((a) => (
              <Link
                key={a.id}
                href={`/studio/assemblee/${a.id}`}
                className="block p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium truncate flex-1">{a.title}</p>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} />
                  <span className="text-xs text-muted-foreground">
                    {a.date && new Date(a.date).toLocaleDateString('it-IT')}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MaintenanceCard({ items }: { items: MaintenanceResponseDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Wrench className="h-4 w-4 text-amber-500" />
          Interventi
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nessun intervento</p>
        ) : (
          <div className="space-y-3">
            {items.slice(0, 4).map((m) => (
              <Link
                key={m.id}
                href={`/studio/interventi/${m.id}`}
                className="block p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium truncate flex-1">{m.title}</p>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={m.status} />
                  <span className="text-xs text-muted-foreground">{m.supplierName}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
