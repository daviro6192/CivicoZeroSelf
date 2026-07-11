import { numberToItalianWords } from '../number-to-words';

describe('numberToItalianWords', () => {
  it('spells single days used in the minutes opening', () => {
    expect(numberToItalianWords(1)).toBe('uno');
    expect(numberToItalianWords(8)).toBe('otto');
    expect(numberToItalianWords(13)).toBe('tredici');
  });

  it('applies the vowel elision before uno and otto', () => {
    expect(numberToItalianWords(21)).toBe('ventuno');
    expect(numberToItalianWords(28)).toBe('ventotto');
    expect(numberToItalianWords(31)).toBe('trentuno');
  });

  it('spells plain tens and units', () => {
    expect(numberToItalianWords(25)).toBe('venticinque');
    expect(numberToItalianWords(30)).toBe('trenta');
  });

  it('spells years', () => {
    expect(numberToItalianWords(2000)).toBe('duemila');
    expect(numberToItalianWords(2025)).toBe('duemilaventicinque');
    expect(numberToItalianWords(2026)).toBe('duemilaventisei');
    expect(numberToItalianWords(1999)).toBe('millenovecentonovantanove');
  });

  it('handles zero and non-positive input', () => {
    expect(numberToItalianWords(0)).toBe('zero');
    expect(numberToItalianWords(-5)).toBe('zero');
  });
});
