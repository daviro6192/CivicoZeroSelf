'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { History, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import type { UnitOwnershipHistoryItemDto } from '@civicozero/shared/dto/units';

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('it-IT');
}

interface OwnershipHistoryCardProps {
  unitId: string;
  buildingId: string;
}

export function OwnershipHistoryCard({ unitId, buildingId }: OwnershipHistoryCardProps): ReactElement {
  const [items, setItems] = useState<UnitOwnershipHistoryItemDto[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<UnitOwnershipHistoryItemDto[]>(`/units/${unitId}/ownership-history`);
      setItems(res);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [unitId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card className="mt-6">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-2 space-y-0 pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <History className="h-4 w-4 text-muted-foreground" />
          Storico trasferimenti
          {items.length > 0 && (
            <Badge variant="outline" className="ml-1">
              {items.length}
            </Badge>
          )}
        </CardTitle>
        <Link href={`/studio/immobili/${buildingId}/unita/${unitId}/trasferimento`} className="w-full sm:w-auto">
          <Button size="sm" variant="outline" className="w-full sm:w-auto">
            Nuovo trasferimento
          </Button>
        </Link>
      </CardHeader>
      <CardContent>
        <HistoryBody loading={loading} items={items} />
      </CardContent>
    </Card>
  );
}

function HistoryBody({ loading, items }: { loading: boolean; items: UnitOwnershipHistoryItemDto[] }): ReactElement {
  if (loading) {
    return <p className="text-sm text-muted-foreground py-2">Caricamento...</p>;
  }
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground py-2">Nessun trasferimento registrato per questa unità.</p>;
  }
  return <HistoryList items={items} />;
}

function HistoryList({ items }: { items: UnitOwnershipHistoryItemDto[] }): ReactElement {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <HistoryItem key={item.id} item={item} />
      ))}
    </ul>
  );
}

function HistoryItem({ item }: { item: UnitOwnershipHistoryItemDto }): ReactElement {
  return (
    <li className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 p-3 rounded-lg bg-muted/40">
      <div className="text-xs sm:text-sm text-muted-foreground font-mono whitespace-nowrap sm:w-24">
        {fmtDate(item.transferDate)}
      </div>
      <div className="flex items-start sm:items-center gap-1.5 sm:gap-2 flex-wrap text-sm min-w-0">
        <span className="text-muted-foreground truncate">{item.oldCondominoName ?? '—'}</span>
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
        <span className="font-medium truncate">{item.newCondominoName}</span>
      </div>
    </li>
  );
}
