// Ordering helper for the condomini list. Prisma cannot orderBy a to-many relation
// (a condomino owns units through unitCondomini), so the sort is done in memory:
// by unit code with natural ordering (T1, T2, T10), condomini without a unit last,
// then by surname and first name for a stable order among titolari of the same unit.

interface SortableCondomino {
  unitCondomini?: { unit?: { number?: string | null } | null }[] | null;
  user: { firstName?: string | null; lastName?: string | null };
}

function unitKey(condomino: SortableCondomino): string {
  const numbers = (condomino.unitCondomini ?? [])
    .map((uc) => uc.unit?.number)
    .filter((n): n is string => typeof n === 'string' && n.length > 0);
  if (numbers.length === 0) {
    return '';
  }
  return [...numbers].sort((a, b) => a.localeCompare(b, 'it', { numeric: true }))[0] ?? '';
}

function fullName(condomino: SortableCondomino): string {
  return `${condomino.user.lastName ?? ''} ${condomino.user.firstName ?? ''}`;
}

function compareByUnitCode(a: SortableCondomino, b: SortableCondomino): number {
  const ka = unitKey(a);
  const kb = unitKey(b);
  if (ka === '' || kb === '') {
    // condomini without a unit go last; if both lack one, fall back to name
    if (ka !== kb) {
      return ka === '' ? 1 : -1;
    }
  } else {
    const byUnit = ka.localeCompare(kb, 'it', { numeric: true });
    if (byUnit !== 0) {
      return byUnit;
    }
  }
  // same unit (or both without one): keep a stable order by surname then first name
  return fullName(a).localeCompare(fullName(b), 'it');
}

export function sortCondominiByUnit<T extends SortableCondomino>(condomini: T[]): T[] {
  return [...condomini].sort(compareByUnitCode);
}
