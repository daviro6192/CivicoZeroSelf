'use client';

import { type ReactElement, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Lock, FileEdit, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BalanceSheetResponseDto } from '@civicozero/shared/dto/finance';

export interface BalanceSheetOption {
  id: string;
  year: number;
  type: 'preventivo' | 'consuntivo';
  lockedAt: string | null;
}

export function toOptions(items: BalanceSheetResponseDto[]): BalanceSheetOption[] {
  return items
    .map((b) => ({ id: b.id, year: b.year, type: b.type, lockedAt: b.lockedAt ?? null }))
    .sort((a, b) => b.year - a.year || (a.type < b.type ? -1 : 1));
}

function chipLabel(o: BalanceSheetOption): string {
  const type = o.type === 'preventivo' ? 'Preventivo' : 'Consuntivo';
  return `${type} ${String(o.year)}`;
}

function chipState(o: BalanceSheetOption): 'preventivo' | 'bozza' | 'approvato' {
  if (o.type === 'preventivo') {
    return 'preventivo';
  }
  return o.lockedAt ? 'approvato' : 'bozza';
}

const STATE_STYLES: Record<'preventivo' | 'bozza' | 'approvato', { base: string; active: string; icon: string }> = {
  preventivo: {
    base: 'border-slate-200 text-slate-700 hover:bg-slate-50',
    active: 'bg-slate-900 text-white border-slate-900 hover:bg-slate-900',
    icon: 'text-slate-500',
  },
  bozza: {
    base: 'border-amber-300 text-amber-800 hover:bg-amber-50',
    active: 'bg-amber-600 text-white border-amber-600 hover:bg-amber-600',
    icon: 'text-amber-600',
  },
  approvato: {
    base: 'border-emerald-300 text-emerald-800 hover:bg-emerald-50',
    active: 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-700',
    icon: 'text-emerald-700',
  },
};

function StateIcon({ state, active }: { state: 'preventivo' | 'bozza' | 'approvato'; active: boolean }): ReactElement {
  const cls = cn('h-3.5 w-3.5 shrink-0', active ? 'text-white' : STATE_STYLES[state].icon);
  if (state === 'preventivo') {
    return <FileText className={cls} aria-hidden />;
  }
  if (state === 'bozza') {
    return <FileEdit className={cls} aria-hidden />;
  }
  return <Lock className={cls} aria-hidden />;
}

export function useBsidChipSync(buildingId: string, options: BalanceSheetOption[]): (id: string) => void {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const bsid = params.get('bsid');

  useEffect(() => {
    if (options.length === 0 || !buildingId) {
      return;
    }
    const validIds = new Set(options.map((o) => o.id));
    if (bsid && validIds.has(bsid)) {
      return;
    }
    const first = options[0];
    if (!first) {
      return;
    }
    const next = new URLSearchParams(params.toString());
    next.set('bsid', first.id);
    router.replace(`${pathname}?${next.toString()}`);
  }, [bsid, options, buildingId, params, pathname, router]);

  return (id: string): void => {
    const next = new URLSearchParams(params.toString());
    next.set('bsid', id);
    router.replace(`${pathname}?${next.toString()}`);
  };
}

interface BalanceSheetChipsProps {
  options: BalanceSheetOption[];
  value: string | null;
  onChange: (id: string) => void;
}

export function BalanceSheetChips({ options, value, onChange }: BalanceSheetChipsProps): ReactElement | null {
  if (options.length === 0) {
    return null;
  }
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
      {options.map((o) => {
        const active = o.id === value;
        const state = chipState(o);
        const styles = STATE_STYLES[state];
        return (
          <button
            key={o.id}
            type="button"
            onClick={(): void => {
              onChange(o.id);
            }}
            className={cn(
              'shrink-0 snap-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors',
              active ? styles.active : styles.base,
            )}
          >
            <StateIcon state={state} active={active} />
            <span>{chipLabel(o)}</span>
            {state === 'bozza' && <span className="opacity-80">· Bozza</span>}
          </button>
        );
      })}
    </div>
  );
}
