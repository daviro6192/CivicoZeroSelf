import { moltiplicatoreCatastale, computeImu, normalizeCategoria } from '../imu.helpers';

describe('imu helpers', () => {
  it('normalizes cadastral categories', () => {
    expect(normalizeCategoria('a/10')).toBe('A10');
    expect(normalizeCategoria(' C 1 ')).toBe('C1');
  });

  it('resolves the cadastral multipliers', () => {
    expect(moltiplicatoreCatastale('A/10')).toBe(80);
    expect(moltiplicatoreCatastale('D/5')).toBe(80);
    expect(moltiplicatoreCatastale('C/1')).toBe(55);
    expect(moltiplicatoreCatastale('C/3')).toBe(140);
    expect(moltiplicatoreCatastale('B/4')).toBe(140);
    expect(moltiplicatoreCatastale('D/7')).toBe(65);
    expect(moltiplicatoreCatastale('A/2')).toBe(160);
    expect(moltiplicatoreCatastale('C/6')).toBe(160);
  });

  it('computes base, yearly imu and installments', () => {
    const result = computeImu({ categoria: 'A/10', rendita: 1200, possessoPct: 100, aliquota: 10.6 });
    expect(result.moltiplicatore).toBe(80);
    expect(result.base).toBe(100800);
    expect(result.annua).toBe(1068.48);
    expect(result.acconto).toBe(534.24);
    expect(result.saldo).toBe(534.24);
  });

  it('scales by the ownership percentage and splits odd cents on the saldo', () => {
    const result = computeImu({ categoria: 'C/1', rendita: 500, possessoPct: 50, aliquota: 9.5 });
    expect(result.base).toBe(28875);
    expect(result.annua).toBe(137.16);
    expect(result.acconto).toBe(68.58);
    expect(result.saldo).toBe(68.58);
    const odd = computeImu({ categoria: 'C/1', rendita: 501, possessoPct: 50, aliquota: 9.5 });
    expect(odd.acconto + odd.saldo).toBe(odd.annua);
  });
});
