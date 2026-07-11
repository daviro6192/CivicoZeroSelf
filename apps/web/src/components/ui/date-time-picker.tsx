'use client';

import { type ReactElement } from 'react';
import { DatePicker } from '@/components/ui/date-picker';
import { TimeField } from '@/components/ui/time-field';

// keeps the `yyyy-MM-ddTHH:mm` datetime-local string contract, split into a localized date + 24h time
function split(value: string): { date: string; time: string } {
  if (!value) {
    return { date: '', time: '' };
  }
  const parts = value.split('T');
  return { date: parts[0] ?? '', time: (parts[1] ?? '').slice(0, 5) };
}

interface DateTimePickerProps {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  id?: string;
}

export function DateTimePicker({ value, onChange, min, id }: DateTimePickerProps): ReactElement {
  const { date, time } = split(value);
  const minDate = min ? (min.split('T')[0] ?? undefined) : undefined;
  const emit = (d: string, t: string): void => {
    onChange(d ? `${d}T${t || '00:00'}` : '');
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      <DatePicker
        id={id}
        value={date}
        min={minDate}
        onChange={(d) => {
          emit(d, time);
        }}
      />
      <TimeField
        value={time}
        onChange={(t) => {
          emit(date, t);
        }}
      />
    </div>
  );
}
