'use client';

import { type ReactElement } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface IbanEntry {
  iban: string;
  label?: string;
}

interface Props {
  values: IbanEntry[];
  onChange: (next: IbanEntry[]) => void;
  helperText?: string;
}

export function IbanListEditor({ values, onChange, helperText }: Props): ReactElement {
  const items = values.length === 0 ? [{ iban: '', label: '' }] : values;

  function updateAt(i: number, patch: Partial<IbanEntry>): void {
    onChange(items.map((entry, idx) => (idx === i ? { ...entry, ...patch } : entry)));
  }

  function removeAt(i: number): void {
    const next = items.filter((_, idx) => idx !== i);
    onChange(next.length === 0 ? [{ iban: '', label: '' }] : next);
  }

  function addEmpty(): void {
    onChange([...items, { iban: '', label: '' }]);
  }

  return (
    <div className="space-y-2">
      <Label>IBAN</Label>
      {helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}
      <div className="space-y-2">
        {items.map((entry, i) => (
          <div
            key={i}
            className="flex flex-col sm:flex-row gap-2 p-2 rounded-md border bg-background sm:border-0 sm:bg-transparent sm:p-0"
          >
            <Input
              placeholder="IT60 X054 2811 1010 0000 0123 456"
              value={entry.iban}
              onChange={(e) => {
                updateAt(i, { iban: e.target.value });
              }}
              className="flex-1 font-mono uppercase"
            />
            <div className="flex gap-2">
              <Input
                placeholder="Etichetta (opzionale)"
                value={entry.label ?? ''}
                onChange={(e) => {
                  updateAt(i, { label: e.target.value });
                }}
                className="flex-1 sm:w-48"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 w-9 p-0 shrink-0"
                onClick={() => {
                  removeAt(i);
                }}
                aria-label="Rimuovi IBAN"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" onClick={addEmpty}>
        <Plus className="h-4 w-4 mr-1" /> Aggiungi IBAN
      </Button>
    </div>
  );
}
