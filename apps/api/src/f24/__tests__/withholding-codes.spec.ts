import { resolveCodiceTributo, CODICI_TRIBUTO } from '../withholding-codes';

describe('resolveCodiceTributo', () => {
  it('maps 20% withholding to 1040 regardless of the subject', () => {
    expect(resolveCodiceTributo(20, 'RSSMRA80A01H501U')).toBe(CODICI_TRIBUTO.ritenuta20);
    expect(resolveCodiceTributo(20, '01234567890')).toBe('1040');
    expect(resolveCodiceTributo(20, null)).toBe('1040');
  });

  it('maps 4% withholding to 1019 for natural persons (16-char alphanumeric cf)', () => {
    expect(resolveCodiceTributo(4, 'RSSMRA80A01H501U')).toBe('1019');
    expect(resolveCodiceTributo(4, ' rssmra80a01h501u ')).toBe('1019');
  });

  it('maps 4% withholding to 1020 for ires subjects (numeric or missing cf)', () => {
    expect(resolveCodiceTributo(4, '01234567890')).toBe('1020');
    expect(resolveCodiceTributo(4, null)).toBe('1020');
    expect(resolveCodiceTributo(4, undefined)).toBe('1020');
    expect(resolveCodiceTributo(4, '1234567890123456')).toBe('1020');
  });

  it('returns null when no withholding applies', () => {
    expect(resolveCodiceTributo(0, 'RSSMRA80A01H501U')).toBeNull();
  });
});
