import { sortCondominiByUnit } from '../condomini.list-sort';

function c(
  units: string[],
  lastName = 'Zzz',
  firstName = 'Zzz',
): {
  unitCondomini: { unit: { number: string } }[];
  user: { firstName: string; lastName: string };
} {
  return {
    unitCondomini: units.map((number) => ({ unit: { number } })),
    user: { firstName, lastName },
  };
}

describe('sortCondominiByUnit', () => {
  it('orders by unit code with natural ordering (T2 before T10)', () => {
    const sorted = sortCondominiByUnit([c(['T10']), c(['T2']), c(['T1'])]);
    expect(sorted.map((x) => x.unitCondomini[0]?.unit.number)).toEqual(['T1', 'T2', 'T10']);
  });

  it('uses the smallest unit code for condomini owning several units', () => {
    const sorted = sortCondominiByUnit([c(['T9', 'T3']), c(['T5'])]);
    expect(sorted.map((x) => x.unitCondomini[0]?.unit.number)).toEqual(['T9', 'T5']);
  });

  it('places condomini without any unit last', () => {
    const sorted = sortCondominiByUnit([c([], 'Bianchi'), c(['T1'])]);
    expect(sorted.map((x) => x.user.lastName)).toEqual(['Zzz', 'Bianchi']);
  });

  it('breaks ties on the same unit by surname then first name', () => {
    const sorted = sortCondominiByUnit([
      c(['T1'], 'Verdi', 'Anna'),
      c(['T1'], 'Bianchi', 'Carlo'),
      c(['T1'], 'Bianchi', 'Aldo'),
    ]);
    expect(sorted.map((x) => `${x.user.lastName} ${x.user.firstName}`)).toEqual([
      'Bianchi Aldo',
      'Bianchi Carlo',
      'Verdi Anna',
    ]);
  });

  it('does not mutate the input array', () => {
    const input = [c(['T2']), c(['T1'])];
    const copy = [...input];
    sortCondominiByUnit(input);
    expect(input).toEqual(copy);
  });
});
