'use client';

import { type ReactElement } from 'react';
import { Input } from '@/components/ui/input';

// 24h time as a plain `HH:MM` string, independent of the browser locale (no AM/PM)
function formatTime(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '').slice(0, 4);
  if (digits.length < 3) {
    return digits;
  }
  if (digits.length < 4) {
    return `${digits.slice(0, 2)}:${digits.slice(2)}`;
  }
  const hh = String(Math.min(23, Number(digits.slice(0, 2)))).padStart(2, '0');
  const mm = String(Math.min(59, Number(digits.slice(2, 4)))).padStart(2, '0');
  return `${hh}:${mm}`;
}

interface TimeFieldProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
}

export function TimeField({ value, onChange, id }: TimeFieldProps): ReactElement {
  return (
    <Input
      id={id}
      type="text"
      inputMode="numeric"
      placeholder="hh:mm"
      maxLength={5}
      value={value}
      // select the whole value on focus so tapping an already filled field (e.g. the "00:00" set when a
      // date is picked) lets the user overtype it instead of being blocked by maxLength on desktop and mobile
      onFocus={(e) => {
        e.currentTarget.select();
      }}
      onChange={(e) => {
        onChange(formatTime(e.target.value));
      }}
    />
  );
}
