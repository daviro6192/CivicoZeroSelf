import type { MatchSeverityDto } from '@civicozero/shared/dto/finance';

export function fmtEUR(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

export const SEVERITY_META: Record<
  MatchSeverityDto,
  { label: string; badge: 'default' | 'secondary' | 'destructive' | 'outline'; dot: string }
> = {
  green: { label: 'Match perfetto', badge: 'default', dot: 'bg-emerald-500' },
  yellow: { label: 'Match parziale', badge: 'secondary', dot: 'bg-amber-500' },
  red: { label: 'Nessun match', badge: 'destructive', dot: 'bg-red-500' },
};

// Quick-entry account options for red movements.
export const QUICK_EXPENSE_OPTIONS = [
  { value: '5.50', label: '5.50 Spese bancarie' },
  { value: '5.90', label: '5.90 Altri costi' },
  { value: '5.20', label: '5.20 Manutenzioni' },
  { value: '5.30', label: '5.30 Assicurazione' },
  { value: '5.40', label: '5.40 Compenso amministratore' },
  { value: '5.60', label: '5.60 Canone unico patrimoniale' },
];

export const QUICK_INCOME_OPTIONS = [
  { value: '4.03', label: '4.03 Interessi di mora' },
  { value: '4.10', label: '4.10 Altri ricavi' },
  { value: '4.02', label: '4.02 Quote straordinarie' },
  { value: '4.20', label: '4.20 Redditi da parti comuni' },
];
