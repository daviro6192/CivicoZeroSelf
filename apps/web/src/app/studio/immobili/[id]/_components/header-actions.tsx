'use client';

import { type ReactElement, useEffect, useState } from 'react';
import Link from 'next/link';
import { Inbox, Pencil, QrCode } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';

export function usePendingAccessCount(buildingId: string): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    void api<{ meta: { total: number } }>(`/buildings/${buildingId}/access-requests?status=pending&limit=1`, {
      silent: true,
    })
      .then((res) => {
        if (!cancelled) {
          setCount(res.meta.total);
        }
      })
      .catch(() => {});
    return (): void => {
      cancelled = true;
    };
  }, [buildingId]);
  return count;
}

export function BuildingHeaderActions({ id, pendingCount }: { id: string; pendingCount: number }): ReactElement {
  return (
    <div className="flex items-center gap-2">
      <Link href={`/studio/immobili/${id}/qr-accesso`}>
        <Button variant="outline" size="sm">
          <QrCode className="h-4 w-4 sm:mr-2" />
          <span className="hidden sm:inline">QR accesso</span>
          <span className="sm:hidden">QR</span>
        </Button>
      </Link>
      {pendingCount > 0 && (
        <Link href={`/studio/immobili/${id}/richieste-accesso`}>
          <Button variant="outline" size="sm" className="relative">
            <Inbox className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Richieste</span>
            <Badge className="ml-1 sm:ml-2 bg-amber-500 hover:bg-amber-500 text-white px-1.5 py-0 text-[10px] h-5 min-w-5">
              {pendingCount}
            </Badge>
          </Button>
        </Link>
      )}
      <Link href={`/studio/immobili/${id}/modifica`} aria-label="Modifica">
        <Button variant="outline" size="sm">
          <Pencil className="h-4 w-4 sm:mr-2" />
          <span className="hidden sm:inline">Modifica</span>
        </Button>
      </Link>
    </div>
  );
}
