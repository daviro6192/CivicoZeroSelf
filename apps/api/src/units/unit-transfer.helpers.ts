export interface RateForTransfer {
  id: string;
  dueDate: Date;
  status: string;
}

export function shouldTransferRate(rate: RateForTransfer, transferDate: Date): boolean {
  if (rate.status === 'paid' || rate.status === 'partially_paid') {
    return false;
  }
  return rate.dueDate.getTime() >= transferDate.getTime();
}

export function splitRateIdsByTransfer(
  rates: RateForTransfer[],
  transferDate: Date,
): { toTransfer: string[]; keep: string[] } {
  const toTransfer: string[] = [];
  const keep: string[] = [];
  for (const r of rates) {
    if (shouldTransferRate(r, transferDate)) {
      toTransfer.push(r.id);
    } else {
      keep.push(r.id);
    }
  }
  return { toTransfer, keep };
}
