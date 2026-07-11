'use client';

import { type ReactElement } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PersonOption {
  condominoId: string;
  condominoName: string;
}

function RoleSelect({
  label,
  value,
  people,
  onChange,
}: {
  label: string;
  value: string | null;
  people: PersonOption[];
  onChange: (condominoId: string | null) => void;
}): ReactElement {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <Select
        value={value ?? 'none'}
        onValueChange={(v) => {
          onChange(v === 'none' ? null : v);
        }}
      >
        <SelectTrigger className="h-9 w-full text-sm">
          <SelectValue placeholder="Nessuno" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Nessuno</SelectItem>
          {people.map((o) => (
            <SelectItem key={o.condominoId} value={o.condominoId}>
              {o.condominoName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function PresidencySelect({
  people,
  presidentId,
  secretaryId,
  onPresident,
  onSecretary,
}: {
  people: PersonOption[];
  presidentId: string | null;
  secretaryId: string | null;
  onPresident: (condominoId: string | null) => void;
  onSecretary: (condominoId: string | null) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <RoleSelect label="Presidente" value={presidentId} people={people} onChange={onPresident} />
      <RoleSelect label="Segretario" value={secretaryId} people={people} onChange={onSecretary} />
    </div>
  );
}
