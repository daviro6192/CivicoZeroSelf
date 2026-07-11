import { unitMillesimiHolderId, computeMillesimiByCondomino } from '../millesimi-attribution.helpers';

describe('unitMillesimiHolderId', () => {
  it('returns the main owner of the owner group', () => {
    const holder = unitMillesimiHolderId([
      { condominoId: 'ugo', titolo: 'comproprietario', isMain: true },
      { condominoId: 'pia', titolo: 'comproprietario', isMain: false },
    ]);
    expect(holder).toBe('ugo');
  });

  it('falls back to the proprietario when no isMain is set', () => {
    const holder = unitMillesimiHolderId([
      { condominoId: 'a', titolo: 'comproprietario', isMain: false },
      { condominoId: 'b', titolo: 'proprietario', isMain: false },
    ]);
    expect(holder).toBe('b');
  });

  it('falls back to the first owner-group member', () => {
    const holder = unitMillesimiHolderId([
      { condominoId: 'a', titolo: 'comproprietario', isMain: false },
      { condominoId: 'b', titolo: 'comproprietario', isMain: false },
    ]);
    expect(holder).toBe('a');
  });

  it('falls back to the only entitled link when no owner is present', () => {
    const holder = unitMillesimiHolderId([{ condominoId: 'u', titolo: 'usufruttuario', isMain: false }]);
    expect(holder).toBe('u');
  });

  it('returns null when there are no links', () => {
    expect(unitMillesimiHolderId([])).toBeNull();
  });
});

describe('computeMillesimiByCondomino', () => {
  it('attributes a co-owned unit only to the main owner', () => {
    const map = computeMillesimiByCondomino([
      {
        millesimi: 100,
        unitCondomini: [
          { condominoId: 'ugo', titolo: 'comproprietario', isMain: true },
          { condominoId: 'pia', titolo: 'comproprietario', isMain: false },
        ],
      },
    ]);
    expect(map.get('ugo')).toBe(100);
    expect(map.get('pia')).toBeUndefined();
  });

  it('sums multiple units held by the same condomino', () => {
    const map = computeMillesimiByCondomino([
      { millesimi: 60, unitCondomini: [{ condominoId: 'a', titolo: 'proprietario', isMain: true }] },
      { millesimi: 40, unitCondomini: [{ condominoId: 'a', titolo: 'proprietario', isMain: true }] },
    ]);
    expect(map.get('a')).toBe(100);
  });

  it('handles Decimal millesimi values', () => {
    const map = computeMillesimiByCondomino([
      {
        millesimi: { toNumber: () => 33.5 },
        unitCondomini: [{ condominoId: 'a', titolo: 'proprietario', isMain: true }],
      },
    ]);
    expect(map.get('a')).toBe(33.5);
  });
});
