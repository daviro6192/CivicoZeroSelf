import type { AdminCouponDto } from '@civicozero/shared/dto/admin';

const DURATION_LABELS: Record<string, string> = {
  once: 'Una volta',
  forever: 'Per sempre',
  repeating: 'Ricorrente',
};

export function fmtDuration(c: AdminCouponDto): string {
  if (c.duration === 'repeating') {
    return `Ricorrente (${String(c.durationInMonths ?? 0)} mesi)`;
  }
  return DURATION_LABELS[c.duration] ?? c.duration;
}

export function fmtDiscount(c: AdminCouponDto): string {
  if (c.type === 'percent') {
    return `-${String(c.value)}%`;
  }
  return `-${new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: (c.currency ?? 'eur').toUpperCase(),
  }).format(c.value / 100)}`;
}

export function fmtDate(iso?: string): string {
  if (!iso) {
    return '—';
  }
  return new Date(iso).toLocaleDateString('it-IT');
}

export function fmtUsage(c: AdminCouponDto): string {
  if (!c.maxRedemptions) {
    return String(c.timesRedeemed);
  }
  return `${String(c.timesRedeemed)} / ${String(c.maxRedemptions)}`;
}

export function fmtAmountDiscount(amount: number, currency: string): string {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

export function generateRandomCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const part = (n: number): string =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${part(4)}-${part(4)}`;
}
