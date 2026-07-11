'use client';

import { type ReactElement } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DelegateOption {
  condominoId: string;
  condominoName: string;
}

export function DelegationSelect({
  value,
  others,
  onChange,
}: {
  value: string | null;
  others: DelegateOption[];
  onChange: (condominoId: string | null) => void;
}): ReactElement {
  return (
    <Select
      value={value ?? 'none'}
      onValueChange={(v) => {
        onChange(v === 'none' ? null : v);
      }}
    >
      <SelectTrigger className="h-8 w-full sm:w-64 text-xs">
        <SelectValue placeholder="Delega a..." />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Nessuna delega</SelectItem>
        {others.map((o) => (
          <SelectItem key={o.condominoId} value={o.condominoId}>
            Delega a {o.condominoName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
