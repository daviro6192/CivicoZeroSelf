'use client';

import { type CSSProperties, type ReactElement } from 'react';
import { DayPicker, type DayPickerProps } from 'react-day-picker';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import 'react-day-picker/style.css';

// theme the calendar with the app primary (navy) so selection/today match the UI
const themeStyle = {
  '--rdp-accent-color': 'hsl(213, 60%, 23%)',
  '--rdp-accent-background-color': 'hsl(213, 40%, 96%)',
  '--rdp-today-color': 'hsl(213, 60%, 23%)',
} as CSSProperties;

export function Calendar({ className, ...props }: DayPickerProps): ReactElement {
  return (
    <DayPicker
      locale={it}
      showOutsideDays
      captionLayout="dropdown"
      startMonth={new Date(1920, 0)}
      endMonth={new Date(new Date().getFullYear() + 10, 11)}
      className={cn('p-3', className)}
      style={themeStyle}
      {...props}
    />
  );
}
