import { CondominoSummaryDto } from '@civicozero/shared';
import { getStudioBuildingNames, paginateCondomini, withResolvedBuildingName } from '../condomini.queries';

function mockCondomino(id: string, buildingId: string, units: { number: string }[]): any {
  return {
    id,
    buildingId,
    phone: null,
    isActive: true,
    sharingMethod: 'email',
    user: { firstName: 'Mario', lastName: 'Bianchi', email: `${id}@test.it` },
    unitCondomini: units.map((u, i) => ({
      titolo: 'proprietario',
      isMain: i === 0,
      unit: { number: u.number, floor: 1, millesimi: 10, building: { id: buildingId, name: 'FromUnit' } },
    })),
    _count: { delinquencies: 0 },
  };
}

describe('condomini.queries building name helpers', () => {
  describe('getStudioBuildingNames', () => {
    it('builds a map of building id to name for the studio', async () => {
      const findMany = jest.fn(() =>
        Promise.resolve([
          { id: 'b1', name: 'Aurora' },
          { id: 'b2', name: 'Belvedere' },
        ]),
      );
      const prisma = { client: { building: { findMany } } } as any;

      const names = await getStudioBuildingNames(prisma, 'st1');

      expect(findMany).toHaveBeenCalledWith({ where: { studioId: 'st1' }, select: { id: true, name: true } });
      expect(names.get('b1')).toBe('Aurora');
      expect(names.get('b2')).toBe('Belvedere');
    });

    it('returns an empty map when the studio has no buildings', async () => {
      const prisma = { client: { building: { findMany: jest.fn(() => Promise.resolve([])) } } } as any;
      const names = await getStudioBuildingNames(prisma, 'st1');
      expect(names.size).toBe(0);
    });
  });

  describe('withResolvedBuildingName', () => {
    const names = new Map([['b1', 'Aurora']]);

    it('fills an empty building name from the map', () => {
      const summary = Object.assign(new CondominoSummaryDto(), { buildingName: '' });
      const result = withResolvedBuildingName(summary, 'b1', names);
      expect(result.buildingName).toBe('Aurora');
    });

    it('keeps an already resolved building name untouched', () => {
      const summary = Object.assign(new CondominoSummaryDto(), { buildingName: 'Existing' });
      const result = withResolvedBuildingName(summary, 'b1', names);
      expect(result.buildingName).toBe('Existing');
    });

    it('leaves the name empty when the building is not in the map', () => {
      const summary = Object.assign(new CondominoSummaryDto(), { buildingName: '' });
      const result = withResolvedBuildingName(summary, 'unknown', names);
      expect(result.buildingName).toBe('');
    });
  });

  describe('paginateCondomini', () => {
    const names = new Map([['b1', 'Aurora']]);

    it('resolves building name from the map for a condomino without a unit', () => {
      const all = [mockCondomino('c1', 'b1', [])];
      const { data, total } = paginateCondomini(all, {}, names);
      expect(total).toBe(1);
      expect(data[0]?.hasUnit).toBe(false);
      expect(data[0]?.buildingName).toBe('Aurora');
    });

    it('keeps the unit-derived building name when the condomino has a unit', () => {
      const all = [mockCondomino('c1', 'b1', [{ number: '1A' }])];
      const { data } = paginateCondomini(all, {}, names);
      expect(data[0]?.hasUnit).toBe(true);
      expect(data[0]?.buildingName).toBe('FromUnit');
    });

    it('paginates according to page and limit', () => {
      const all = [
        mockCondomino('c1', 'b1', [{ number: '1A' }]),
        mockCondomino('c2', 'b1', [{ number: '2A' }]),
        mockCondomino('c3', 'b1', [{ number: '3A' }]),
      ];
      const { data, total } = paginateCondomini(all, { page: 2, limit: 2 }, names);
      expect(total).toBe(3);
      expect(data).toHaveLength(1);
    });
  });
});
