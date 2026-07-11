'use client';

import { type ReactElement } from 'react';
import { ComboSelect } from '@/components/ui/combo-select';

const ALL_VALUE = '__all__';

function buildYearOptions(): { value: string; label: string }[] {
  const current = new Date().getFullYear();
  const years: number[] = [];
  for (let y = current + 1; y >= current - 5; y -= 1) {
    years.push(y);
  }
  return [{ value: ALL_VALUE, label: 'Tutti' }, ...years.map((y) => ({ value: String(y), label: String(y) }))];
}

interface RatePeriodSelectorProps {
  year: string;
  onYear: (v: string) => void;
  quarter: string;
  onQuarter: (v: string) => void;
}

export function RatePeriodSelector({ year, onYear, quarter, onQuarter }: RatePeriodSelectorProps): ReactElement {
  const yearValue = year === '' ? ALL_VALUE : year;
  const quarterValue = quarter === '' ? ALL_VALUE : quarter;
  return (
    <div className="flex flex-wrap items-end gap-3 sm:gap-4">
      <ComboSelect
        label="Anno"
        value={yearValue}
        onChange={(v): void => {
          onYear(v === ALL_VALUE ? '' : v);
        }}
        options={buildYearOptions()}
        className="w-full sm:w-32"
      />
      <ComboSelect
        label="Trimestre"
        value={quarterValue}
        onChange={(v): void => {
          onQuarter(v === ALL_VALUE ? '' : v);
        }}
        options={[
          { value: ALL_VALUE, label: 'Tutti' },
          ...['Q1', 'Q2', 'Q3', 'Q4'].map((q) => ({ value: q, label: q })),
        ]}
        className="w-full sm:w-32"
      />
    </div>
  );
}
