'use client';

import { type ReactElement } from 'react';
import { DatePicker } from '@/components/ui/date-picker';
import { TimeField } from '@/components/ui/time-field';

export function NativeInput({
  label,
  id,
  type,
  value,
  onChange,
  required,
}: {
  label: string;
  id: string;
  type: 'date' | 'time';
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-destructive-500 ml-0.5">*</span>}
      </label>
      {type === 'date' ? (
        <DatePicker id={id} value={value} onChange={onChange} />
      ) : (
        <TimeField id={id} value={value} onChange={onChange} />
      )}
    </div>
  );
}
