'use client';

import { type ReactElement, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { exportBalanceSheetToXlsx } from '@/app/studio/finanze/import-bilancio/_lib';
import type { BalanceSheetResponseDto } from '@civicozero/shared';

interface Props {
  balanceSheetId: string | null;
  buildingId: string;
  size?: 'sm' | 'default';
}

export function BalanceSheetExportButton({ balanceSheetId, buildingId, size = 'sm' }: Props): ReactElement | null {
  const [busy, setBusy] = useState(false);
  const buildings = useBuildingOptions();

  if (!balanceSheetId) {
    return null;
  }

  const handleClick = async (): Promise<void> => {
    setBusy(true);
    try {
      const bs = await api<BalanceSheetResponseDto>(`/balance-sheets/${balanceSheetId}`);
      const buildingName = buildings.find((b) => b.id === buildingId)?.name ?? 'immobile';
      exportBalanceSheetToXlsx(bs, buildingName);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Errore export XLSX');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant="outline"
      size={size}
      disabled={busy}
      onClick={() => {
        void handleClick();
      }}
    >
      {busy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
      Esporta XLS
    </Button>
  );
}
