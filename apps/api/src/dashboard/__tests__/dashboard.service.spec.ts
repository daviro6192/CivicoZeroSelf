import { NotFoundException } from '@nestjs/common';
import { DashboardService } from '../dashboard.service';

const STUDIO_ID = 'studio-1';
const BUILDING_ID = 'building-1';

const BUILDINGS = [{ id: BUILDING_ID }, { id: 'building-2' }];

function createPrismaMock() {
  return {
    client: {
      building: {
        findMany: jest.fn(() => Promise.resolve(BUILDINGS)),
        findUnique: jest.fn(() =>
          Promise.resolve({
            id: BUILDING_ID,
            studioId: STUDIO_ID,
            unitsCount: 12,
            balance: 15000,
            delinquencyTotal: 2000,
          }),
        ),
        count: jest.fn(() => Promise.resolve(2)),
        aggregate: jest.fn(() =>
          Promise.resolve({
            _sum: { delinquencyTotal: 4200, balance: 85000 },
          }),
        ),
      },
      condomino: {
        count: jest.fn(() => Promise.resolve(20)),
      },
      ticket: {
        count: jest.fn((args: unknown) => {
          const { where } = args as { where?: { createdAt?: { gte?: Date; lt?: Date } } };
          if (where?.createdAt?.lt) return Promise.resolve(0);
          return Promise.resolve(5);
        }),
        findMany: jest.fn((args: unknown) => {
          const { where } = args as { where?: { createdAt?: { gte?: Date } } };
          if (where?.createdAt?.gte) {
            return Promise.resolve([{ title: 'Riparazione Citofono' }, { title: 'Manutenzione Caldaia' }]);
          }
          return Promise.resolve([
            {
              id: 't1',
              title: 'Leak',
              status: 'aperto',
              priority: 'alta',
              createdAt: new Date('2026-04-01'),
              building: { name: 'Aurora' },
              condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
            },
          ]);
        }),
      },
      delinquency: {
        aggregate: jest.fn(() => Promise.resolve({ _sum: { totalOwed: 1500 } })),
      },
      assembly: {
        findMany: jest.fn(() =>
          Promise.resolve([
            {
              id: 'a1',
              title: 'Assemblea ordinaria',
              date: new Date('2026-05-10'),
              time: '18:00',
              type: 'ordinaria',
              status: 'convocata',
              building: { name: 'Aurora' },
            },
          ]),
        ),
        findFirst: jest.fn(() =>
          Promise.resolve({
            date: new Date('2026-05-10'),
            title: 'Assemblea ordinaria',
          }),
        ),
      },
      maintenance: {
        count: jest.fn(() => Promise.resolve(1)),
      },
      transaction: {
        aggregate: jest.fn((args: unknown) => {
          const type = (args as { where?: { type?: string } }).where?.type;
          if (type === 'entrata') return Promise.resolve({ _sum: { amount: 30000 } });
          if (type === 'uscita') return Promise.resolve({ _sum: { amount: 12000 } });
          return Promise.resolve({ _sum: { amount: 10000 } });
        }),
      },
    },
  };
}

describe('DashboardService', () => {
  let service: DashboardService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new DashboardService(prisma as never);
  });

  describe('getStudioDashboard', () => {
    it('returns aggregated studio data', async () => {
      const result = await service.getStudioDashboard(STUDIO_ID);

      expect(result.buildingsCount).toBe(2);
      expect(result.condominiCount).toBe(20);
      expect(result.openTickets).toBe(5);
      expect(result.totalDelinquency).toBe(4200);
      // derived from active transactions (30000 income - 12000 expenses), not the stale building.balance
      expect(result.totalBalance).toBe(18000);
    });

    it('includes recent tickets', async () => {
      const result = await service.getStudioDashboard(STUDIO_ID);
      const tickets = result.recentTickets as Record<string, unknown>[];

      expect(tickets).toHaveLength(1);
      expect(tickets.at(0)?.title).toBe('Leak');
      expect(tickets.at(0)?.buildingName).toBe('Aurora');
      expect(tickets.at(0)?.condominoName).toBe('Mario Rossi');
    });

    it('includes upcoming assemblies', async () => {
      const result = await service.getStudioDashboard(STUDIO_ID);
      const assemblies = result.upcomingAssemblies as Record<string, unknown>[];

      expect(assemblies).toHaveLength(1);
      expect(assemblies.at(0)?.title).toBe('Assemblea ordinaria');
      expect(assemblies.at(0)?.buildingName).toBe('Aurora');
    });

    it('includes balance trend with 6 months', async () => {
      const result = await service.getStudioDashboard(STUDIO_ID);
      const trend = result.balanceTrend as { month: string; balance: number }[];

      expect(trend).toHaveLength(6);
      expect(trend.at(0)?.month).toMatch(/^\d{4}-\d{2}$/);
      expect(trend.at(0)?.balance).toBe(10000);
    });

    it('includes delinquency trend with 7 months', async () => {
      const result = await service.getStudioDashboard(STUDIO_ID);
      const trend = result.delinquencyTrend as { month: string; amount: number }[];

      expect(trend).toHaveLength(7);
      expect(trend.at(0)?.month).toMatch(/^\d{4}-\d{2}$/);
      expect(trend.at(0)?.amount).toBe(1500);
    });

    it('includes today ticket titles and delta vs yesterday', async () => {
      const result = await service.getStudioDashboard(STUDIO_ID);

      expect(result.recentTicketTitles).toEqual(['Riparazione Citofono', 'Manutenzione Caldaia']);
      expect(result.openTicketsDeltaYesterday).toBe(2);
    });

    it('queries buildings filtered by studioId', async () => {
      await service.getStudioDashboard(STUDIO_ID);

      expect(prisma.client.building.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { studioId: STUDIO_ID, isActive: true },
        }),
      );
    });
  });

  describe('getBuildingDashboard', () => {
    it('returns building overview data', async () => {
      const result = await service.getBuildingDashboard(BUILDING_ID, STUDIO_ID);

      expect(result.buildingId).toBe(BUILDING_ID);
      expect(result.unitsCount).toBe(12);
      expect(result.condominiCount).toBe(20);
      // derived from active transactions (30000 income - 12000 expenses), not the stale building.balance
      expect(result.balance).toBe(18000);
      expect(result.delinquencyTotal).toBe(2000);
      expect(result.openTickets).toBe(5);
      expect(result.activeMaintenances).toBe(1);
    });

    it('includes next assembly info', async () => {
      const result = await service.getBuildingDashboard(BUILDING_ID, STUDIO_ID);

      expect(result.nextAssemblyDate).toBe('2026-05-10');
      expect(result.nextAssemblyTitle).toBe('Assemblea ordinaria');
    });

    it('throws when building not found', async () => {
      prisma.client.building.findUnique.mockResolvedValue(null as never);

      await expect(service.getBuildingDashboard('unknown', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });

    it('throws when building belongs to different studio', async () => {
      prisma.client.building.findUnique.mockResolvedValue({
        id: BUILDING_ID,
        studioId: 'other-studio',
        unitsCount: 12,
        balance: 15000,
        delinquencyTotal: 2000,
      });

      await expect(service.getBuildingDashboard(BUILDING_ID, STUDIO_ID)).rejects.toThrow(NotFoundException);
    });

    it('returns undefined for next assembly when none scheduled', async () => {
      prisma.client.assembly.findFirst.mockResolvedValue(null as never);

      const result = await service.getBuildingDashboard(BUILDING_ID, STUDIO_ID);

      expect(result.nextAssemblyDate).toBeUndefined();
      expect(result.nextAssemblyTitle).toBeUndefined();
    });
  });
});
