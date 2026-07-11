// Due date rules for condominium withholding payments: natural deadline on the
// 16th of the month after the payment; below the threshold the payment can be
// deferred to the fixed deadlines of June 16 and December 16.

export function day16(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 16));
}

export function todayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function naturalDueDate(paymentDate: Date): Date {
  const year = paymentDate.getUTCFullYear();
  const month = paymentDate.getUTCMonth() + 1;
  return month === 12 ? day16(year + 1, 1) : day16(year, month + 1);
}

export function nextFixedDeadline(from: Date): Date {
  const year = from.getUTCFullYear();
  const june = day16(year, 6);
  if (from <= june) {
    return june;
  }
  const december = day16(year, 12);
  if (from <= december) {
    return december;
  }
  return day16(year + 1, 6);
}

export function computeDueDate(latestPaymentDate: Date, thresholdReached: boolean): Date {
  const natural = naturalDueDate(latestPaymentDate);
  return thresholdReached ? natural : nextFixedDeadline(natural);
}
