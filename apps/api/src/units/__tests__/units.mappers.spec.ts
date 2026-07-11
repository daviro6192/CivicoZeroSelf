import { buildUnitUpdateData, mapTitolare } from '../units.mappers';

describe('units mappers', () => {
  describe('buildUnitUpdateData', () => {
    it('includes only defined keys', () => {
      const data = buildUnitUpdateData({ floor: 2, number: '2B' });
      expect(data).toEqual({ floor: 2, number: '2B' });
    });

    it('returns an empty object for an empty dto', () => {
      expect(buildUnitUpdateData({})).toEqual({});
    });

    it('keeps falsy but defined values', () => {
      const data = buildUnitUpdateData({ floor: 0, occupantsCount: 0 });
      expect(data).toEqual({ floor: 0, occupantsCount: 0 });
    });
  });

  describe('mapTitolare', () => {
    it('maps condomino name and titolo', () => {
      const dto = mapTitolare({
        id: 'uc1',
        condominoId: 'c1',
        titolo: 'proprietario',
        isMain: true,
        condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
      } as never);
      expect(dto.condominoName).toBe('Mario Rossi');
      expect(dto.titolo).toBe('proprietario');
      expect(dto.isMain).toBe(true);
    });
  });
});
