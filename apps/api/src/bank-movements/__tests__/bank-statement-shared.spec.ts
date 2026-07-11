import { parseAmount, parseDate, findIban, normalizeIban } from '../bank-statement-shared';

describe('parseAmount', () => {
  it('parses italian decimal format', () => {
    expect(parseAmount('1.234,56')).toBe(1234.56);
    expect(parseAmount('-500,00')).toBe(-500);
  });

  it('parses english decimal format', () => {
    expect(parseAmount('1,234.56')).toBe(1234.56);
    expect(parseAmount('1234.56')).toBe(1234.56);
  });

  it('strips euro symbol and spaces', () => {
    expect(parseAmount('€ 250,00')).toBe(250);
  });

  it('strips currency codes and trailing symbols', () => {
    expect(parseAmount('1.234,56 €')).toBe(1234.56);
    expect(parseAmount('EUR 1.234,56')).toBe(1234.56);
  });

  it('reads accounting parentheses as negative', () => {
    expect(parseAmount('(1.220,00)')).toBe(-1220);
  });

  it('returns undefined for non-numeric content', () => {
    expect(parseAmount('abc')).toBeUndefined();
    expect(parseAmount('')).toBeUndefined();
  });
});

describe('parseDate', () => {
  it('parses dd/mm/yyyy and variants', () => {
    expect(parseDate('15/06/2026')).toBe('2026-06-15');
    expect(parseDate('1-2-2026')).toBe('2026-02-01');
    expect(parseDate('15.06.2026')).toBe('2026-06-15');
  });

  it('parses iso dates', () => {
    expect(parseDate('2026-06-15')).toBe('2026-06-15');
  });

  it('ignores a trailing time part', () => {
    expect(parseDate('15/06/2026 10:30')).toBe('2026-06-15');
    expect(parseDate('2026-06-15T09:00:00')).toBe('2026-06-15');
  });

  it('parses two-digit years with pivot', () => {
    expect(parseDate('15/06/26')).toBe('2026-06-15');
    expect(parseDate('15/06/85')).toBe('1985-06-15');
  });

  it('rejects invalid dates', () => {
    expect(parseDate('32/13/2026')).toBeUndefined();
    expect(parseDate('pippo')).toBeUndefined();
  });
});

describe('findIban', () => {
  it('finds a plain iban', () => {
    expect(findIban('Conto IT60X0542811101000000123456 saldo')).toBe('IT60X0542811101000000123456');
  });

  it('finds an iban with spaces', () => {
    expect(findIban('IBAN: IT60 X054 2811 1010 0000 0123 456')).toBe('IT60X0542811101000000123456');
  });

  it('returns undefined when absent', () => {
    expect(findIban('nessun codice qui')).toBeUndefined();
  });
});

describe('normalizeIban', () => {
  it('uppercases and strips spaces', () => {
    expect(normalizeIban('it60 x054 2811 1010 0000 0123 456')).toBe('IT60X0542811101000000123456');
  });
});
