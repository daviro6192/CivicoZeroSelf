'use client';

import { type ReactElement } from 'react';
import { Dice5 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import type { PlanResponseDto } from '@civicozero/shared/dto/plans';
import { generateRandomCode } from './_coupon-utils';

export function CodeField({ value, onChange }: { value: string; onChange: (v: string) => void }): ReactElement {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="code">Codice</Label>
      <div className="flex gap-2">
        <Input
          id="code"
          value={value}
          onChange={(e) => {
            onChange(e.target.value.toUpperCase());
          }}
          placeholder="WELCOME10"
          className="font-mono"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => {
            onChange(generateRandomCode());
          }}
          title="Genera codice casuale"
          aria-label="Genera codice casuale"
        >
          <Dice5 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function DiscountFields({
  type,
  value,
  onTypeChange,
  onValueChange,
}: {
  type: 'percent' | 'amount';
  value: string;
  onTypeChange: (v: 'percent' | 'amount') => void;
  onValueChange: (v: string) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label>Tipo sconto</Label>
        <Select
          value={type}
          onValueChange={(v) => {
            onTypeChange(v as 'percent' | 'amount');
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="percent">Percentuale</SelectItem>
            <SelectItem value="amount">Importo fisso</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="value">{type === 'percent' ? 'Percentuale (%)' : 'Importo (€)'}</Label>
        <Input
          id="value"
          type="number"
          min="0"
          step={type === 'percent' ? '1' : '0.01'}
          value={value}
          onChange={(e) => {
            onValueChange(e.target.value);
          }}
        />
      </div>
    </div>
  );
}

export function DurationFields({
  duration,
  months,
  onDurationChange,
  onMonthsChange,
}: {
  duration: 'once' | 'forever' | 'repeating';
  months: string;
  onDurationChange: (v: 'once' | 'forever' | 'repeating') => void;
  onMonthsChange: (v: string) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label>Durata</Label>
        <Select
          value={duration}
          onValueChange={(v) => {
            onDurationChange(v as 'once' | 'forever' | 'repeating');
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="once">Una volta</SelectItem>
            <SelectItem value="forever">Per sempre</SelectItem>
            <SelectItem value="repeating">Ricorrente</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {duration === 'repeating' && (
        <div className="space-y-1.5">
          <Label htmlFor="months">Mesi</Label>
          <Input
            id="months"
            type="number"
            min="1"
            value={months}
            onChange={(e) => {
              onMonthsChange(e.target.value);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function ProductRestrictions({
  plans,
  selected,
  onToggle,
}: {
  plans: PlanResponseDto[];
  selected: string[];
  onToggle: (id: string) => void;
}): ReactElement | null {
  const productPlans = plans.filter((p) => p.stripeProductId);
  if (productPlans.length === 0) {
    return null;
  }
  return (
    <div className="space-y-1.5">
      <Label>Limita ai piani (opzionale)</Label>
      <div className="flex flex-wrap gap-2">
        {productPlans.map((p) => (
          <label key={p.id} className="flex items-center gap-1.5 px-2 py-1 border rounded-md cursor-pointer">
            <Checkbox
              checked={selected.includes(p.stripeProductId ?? '')}
              onCheckedChange={() => {
                onToggle(p.stripeProductId ?? '');
              }}
            />
            <span className="text-sm capitalize">{p.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function LimitsFields({
  maxRedemptions,
  expiresAt,
  onMaxChange,
  onExpiresChange,
}: {
  maxRedemptions: string;
  expiresAt: string;
  onMaxChange: (v: string) => void;
  onExpiresChange: (v: string) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label htmlFor="max">Max usi totali</Label>
        <Input
          id="max"
          type="number"
          min="1"
          placeholder="Illimitato"
          value={maxRedemptions}
          onChange={(e) => {
            onMaxChange(e.target.value);
          }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="expires">Scadenza</Label>
        <DatePicker id="expires" value={expiresAt} onChange={onExpiresChange} />
      </div>
    </div>
  );
}
