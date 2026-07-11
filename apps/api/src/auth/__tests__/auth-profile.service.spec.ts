import { AuthProfileService } from '../auth-profile.service';

function createMocks() {
  return {
    prisma: {
      client: {
        condomino: {
          findMany: jest.fn(),
        },
        building: {
          findMany: jest.fn(),
        },
        user: {
          findUnique: jest.fn(),
        },
      },
    },
  };
}

describe('AuthProfileService', () => {
  let service: AuthProfileService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new AuthProfileService(mocks.prisma as any);
  });

  describe('getUserProperties', () => {
    it('returns empty array when no condomino record', async () => {
      mocks.prisma.client.condomino.findMany.mockResolvedValue([]);
      const result = await service.getUserProperties('u1');
      expect(result).toEqual([]);
    });

    it('returns units from all condomino memberships of the user', async () => {
      mocks.prisma.client.condomino.findMany.mockResolvedValue([
        {
          unitCondomini: [
            {
              titolo: 'proprietario',
              unit: { id: 'unit1', building: { id: 'b1', name: 'Building A', address: 'Via Roma', city: 'Milano' } },
            },
          ],
        },
        {
          unitCondomini: [
            {
              titolo: 'proprietario',
              unit: { id: 'unit2', building: { id: 'b2', name: 'Building B', address: 'Via Po', city: 'Torino' } },
            },
          ],
        },
      ]);
      const result = await service.getUserProperties('u1');
      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('building');
      expect(result[1]).toHaveProperty('id', 'unit2');
    });
  });

  describe('getUserBuildings', () => {
    it('returns empty array when the user has no condomino memberships', async () => {
      mocks.prisma.client.condomino.findMany.mockResolvedValue([]);
      mocks.prisma.client.building.findMany.mockResolvedValue([]);
      const result = await service.getUserBuildings('u1');
      expect(result).toEqual([]);
    });

    it('maps each membership to its building and studio, ordered by condomino createdAt', async () => {
      mocks.prisma.client.condomino.findMany.mockResolvedValue([
        { id: 'c1', buildingId: 'b1' },
        { id: 'c2', buildingId: 'b2' },
      ]);
      mocks.prisma.client.building.findMany.mockResolvedValue([
        { id: 'b1', name: 'Aurora', studio: { name: 'Studio Rossi' } },
        { id: 'b2', name: 'Bellavista', studio: { name: 'Studio Verdi' } },
      ]);
      const result = await service.getUserBuildings('u1');
      expect(mocks.prisma.client.condomino.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'u1' }, orderBy: { createdAt: 'asc' } }),
      );
      expect(result).toEqual([
        { buildingId: 'b1', buildingName: 'Aurora', condominoId: 'c1', studioName: 'Studio Rossi' },
        { buildingId: 'b2', buildingName: 'Bellavista', condominoId: 'c2', studioName: 'Studio Verdi' },
      ]);
    });
  });

  describe('getUserStudios', () => {
    it('returns empty array when no studio', async () => {
      mocks.prisma.client.user.findUnique.mockResolvedValue({ studio: null });
      const result = await service.getUserStudios('u1');
      expect(result).toEqual([]);
    });

    it('returns studio with plan name', async () => {
      mocks.prisma.client.user.findUnique.mockResolvedValue({
        studio: { id: 'st1', name: 'Studio A', plan: { name: 'Pro' } },
      });
      const result = await service.getUserStudios('u1');
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('plan', 'Pro');
    });
  });
});
