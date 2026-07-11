'use client';

import { type ReactElement } from 'react';
import { DatePicker } from '@/components/ui/date-picker';
import { PresidencySelect } from './presidency-select';
import { type Participant, usePresidency } from './open-assembly-presence';

export function SummaryPanel({
  participants,
  estimated,
  totals,
  presidency,
  heldDate,
  onHeldDate,
}: {
  participants: Participant[];
  estimated: { heads: number; millesimi: number };
  totals: { heads: number; millesimi: number };
  presidency: ReturnType<typeof usePresidency>;
  heldDate: string;
  onHeldDate: (v: string) => void;
}): ReactElement {
  return (
    <div className="space-y-2 border rounded p-4 bg-muted/30 h-fit">
      <p className="text-sm font-medium">Riepilogo presenze</p>
      <p className="text-xs text-muted-foreground">
        {estimated.heads} su {totals.heads} teste, {estimated.millesimi} su {totals.millesimi} millesimi
      </p>
      <div className="pt-2 border-t mt-2">
        <label htmlFor="held-date" className="text-xs font-medium text-muted-foreground">
          Data di svolgimento <span className="text-destructive">*</span>
        </label>
        <div className="mt-1">
          <DatePicker id="held-date" value={heldDate} onChange={onHeldDate} />
        </div>
        {!heldDate && <p className="text-xs text-destructive mt-1">Seleziona la data per avviare la sessione</p>}
      </div>
      <div className="pt-2 border-t mt-2">
        <PresidencySelect
          people={participants.map((p) => ({ condominoId: p.condominoId, condominoName: p.condominoName }))}
          presidentId={presidency.president}
          secretaryId={presidency.secretary}
          onPresident={presidency.setPresident}
          onSecretary={presidency.setSecretary}
        />
      </div>
    </div>
  );
}
