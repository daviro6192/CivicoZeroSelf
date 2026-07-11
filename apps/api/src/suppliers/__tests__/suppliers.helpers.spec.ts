import { BadRequestException } from '@nestjs/common';
import { splitContactName, assertValidRitenutaType } from '../suppliers.helpers';

describe('assertValidRitenutaType', () => {
  it('accepts 0, 4, 20 and undefined', () => {
    for (const value of [0, 4, 20, undefined]) {
      expect(() => {
        assertValidRitenutaType(value);
      }).not.toThrow();
    }
  });

  it('rejects other rates', () => {
    for (const value of [10, -4, 21]) {
      expect(() => {
        assertValidRitenutaType(value);
      }).toThrow(BadRequestException);
    }
  });
});

describe('splitContactName', () => {
  it('splits "Mario Rossi" into firstName Mario and lastName Rossi', () => {
    expect(splitContactName('Mario Rossi')).toEqual({ firstName: 'Mario', lastName: 'Rossi' });
  });

  it('handles single name "Giuseppe" as firstName only', () => {
    expect(splitContactName('Giuseppe')).toEqual({ firstName: 'Giuseppe', lastName: '' });
  });

  it('handles multi-token name "Maria Anna De Rossi" as firstName + rest', () => {
    expect(splitContactName('Maria Anna De Rossi')).toEqual({
      firstName: 'Maria',
      lastName: 'Anna De Rossi',
    });
  });

  it('trims surrounding whitespace', () => {
    expect(splitContactName('  Mario  Rossi  ')).toEqual({ firstName: 'Mario', lastName: 'Rossi' });
  });

  it('returns empty strings for empty input', () => {
    expect(splitContactName('   ')).toEqual({ firstName: '', lastName: '' });
  });
});
