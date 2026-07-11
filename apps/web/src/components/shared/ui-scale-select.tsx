'use client';

import { type ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { useUiScale, type UiScale } from '@/hooks/use-ui-scale';
import { cn } from '@/lib/utils';

const OPTIONS: Array<{ value: UiScale; label: string; hint: string }> = [
  { value: 'small', label: 'S', hint: 'Compatto' },
  { value: 'medium', label: 'M', hint: 'Standard' },
  { value: 'large', label: 'L', hint: 'Grande' },
];

export function UiScaleSelect(): ReactElement {
  const { scale, setScale } = useUiScale();

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {OPTIONS.map((opt) => (
        <Button
          key={opt.value}
          type="button"
          variant={scale === opt.value ? 'default' : 'outline'}
          size="sm"
          onClick={() => {
            setScale(opt.value);
          }}
          className={cn(scale === opt.value && 'pointer-events-none')}
          aria-pressed={scale === opt.value}
        >
          <span className="font-semibold">{opt.label}</span>
          <span className="ml-1.5 text-xs opacity-80 hidden sm:inline">{opt.hint}</span>
        </Button>
      ))}
    </div>
  );
}
