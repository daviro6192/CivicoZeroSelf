import { validateUnitRow, parseNumeric } from '../units-import.validation';
import { RawUnitRow } from '../units-import.parser';

function row(values: RawUnitRow['values'], rowNumber = 2): RawUnitRow {
  return { row: rowNumber, values };
}

const VALID = {
  number: '12A',
  floor: '3',
  type: 'appartamento',
  sqm: '85,5',
  millesimi: '45,5',
};

describe('parseNumeric', () => {
  it('accepts dot decimals', () => {
    expect(parseNumeric('85.5')).toBe(85.5);
  });

  it('accepts italian comma decimals with dot thousands', () => {
    expect(parseNumeric('1.250,50')).toBe(1250.5);
    expect(parseNumeric('750,00')).toBe(750);
  });

  it('returns null for empty or non-numeric input', () => {
    expect(parseNumeric('')).toBeNull();
    expect(parseNumeric('abc')).toBeNull();
  });
});

describe('validateUnitRow', () => {
  it('parses a valid row and converts decimals', () => {
    const result = validateUnitRow(row({ ...VALID, foglio: '125', renditaCatastale: '750,00', occupantsCount: '3' }));
    expect(result.error).toBeUndefined();
    expect(result.data).toMatchObject({
      number: '12A',
      floor: 3,
      type: 'appartamento',
      sqm: 85.5,
      millesimi: 45.5,
      foglio: '125',
      renditaCatastale: 750,
      occupantsCount: 3,
    });
  });

  it('resolves type labels with accents and spaces', () => {
    expect(validateUnitRow(row({ ...VALID, type: 'Unità indipendente' })).data?.type).toBe('unita_indipendente');
    expect(validateUnitRow(row({ ...VALID, type: 'Box Auto' })).data?.type).toBe('box_auto');
  });

  it('flags a missing number', () => {
    const result = validateUnitRow(row({ ...VALID, number: '' }));
    expect(result.data).toBeUndefined();
    expect(result.error).toEqual({ row: 2, field: 'numero', message: expect.any(String) });
  });

  it('rejects a non-integer floor', () => {
    expect(validateUnitRow(row({ ...VALID, floor: '3.5' })).error?.field).toBe('piano');
  });

  it('rejects an unknown type', () => {
    expect(validateUnitRow(row({ ...VALID, type: 'garage' })).error?.field).toBe('tipo');
  });

  it('rejects a surface below the minimum', () => {
    expect(validateUnitRow(row({ ...VALID, sqm: '0' })).error?.field).toBe('superficie');
  });

  it('rejects millesimi out of range', () => {
    expect(validateUnitRow(row({ ...VALID, millesimi: '1200' })).error?.field).toBe('millesimi');
  });

  it('rejects an invalid rendita catastale', () => {
    expect(validateUnitRow(row({ ...VALID, renditaCatastale: '-5' })).error?.field).toBe('rendita catastale');
  });

  it('rejects a non-integer occupants count', () => {
    expect(validateUnitRow(row({ ...VALID, occupantsCount: '2,5' })).error?.field).toBe('occupanti');
  });
});
