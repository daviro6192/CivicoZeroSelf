import { OnboardingService } from '../onboarding.service';

const USER_ID = 'user-1';
const STUDIO_ID = 'studio-1';
const BUILDINGS = [{ id: 'b1' }, { id: 'b2' }];

function createPrismaMock() {
  return {
    client: {
      building: {
        findMany: jest.fn(() => Promise.resolve(BUILDINGS)),
      },
      unit: { count: jest.fn(() => Promise.resolve(0)) },
      condomino: { count: jest.fn(() => Promise.resolve(0)) },
      document: { count: jest.fn(() => Promise.resolve(0)) },
      emailTemplate: { count: jest.fn(() => Promise.resolve(0)) },
      transaction: { count: jest.fn(() => Promise.resolve(0)) },
      user: {
        findUnique: jest.fn((): Promise<unknown> => Promise.resolve({ onboardingChecklist: null })),
        update: jest.fn((): Promise<unknown> => Promise.resolve({})),
      },
    },
  };
}

describe('OnboardingService', () => {
  let service: OnboardingService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new OnboardingService(prisma as never);
  });

  describe('getState', () => {
    it('returns all false when nothing exists', async () => {
      prisma.client.building.findMany.mockResolvedValue([]);

      const state = await service.getState(USER_ID, STUDIO_ID);

      expect(state.hasBuilding).toBe(false);
      expect(state.hasUnit).toBe(false);
      expect(state.hasCondomino).toBe(false);
      expect(state.hasInvitedCondomino).toBe(false);
      expect(state.hasDocument).toBe(false);
      expect(state.hasConfiguredTemplates).toBe(false);
      expect(state.hasExploredFinance).toBe(false);
      expect(state.tourCompleted).toBe(false);
      expect(state.checklistDismissed).toBe(false);
      expect(state.completedSteps).toBe(0);
      expect(state.totalSteps).toBe(7);
    });

    it('returns true flags when counts are positive', async () => {
      prisma.client.unit.count.mockResolvedValue(5);
      prisma.client.condomino.count.mockResolvedValue(3);
      prisma.client.document.count.mockResolvedValue(1);
      prisma.client.emailTemplate.count.mockResolvedValue(2);
      prisma.client.transaction.count.mockResolvedValue(10);

      const state = await service.getState(USER_ID, STUDIO_ID);

      expect(state.hasBuilding).toBe(true);
      expect(state.hasUnit).toBe(true);
      expect(state.hasCondomino).toBe(true);
      expect(state.hasDocument).toBe(true);
      expect(state.hasConfiguredTemplates).toBe(true);
      expect(state.hasExploredFinance).toBe(true);
      expect(state.hasInvitedCondomino).toBe(true);
      expect(state.completedSteps).toBe(7);
    });

    it('reads tour and checklist state from user json', async () => {
      prisma.client.user.findUnique.mockResolvedValue({
        onboardingChecklist: { tourCompleted: true, checklistDismissed: true },
      } as never);

      const state = await service.getState(USER_ID, STUDIO_ID);

      expect(state.tourCompleted).toBe(true);
      expect(state.checklistDismissed).toBe(true);
    });

    it('handles null onboardingChecklist gracefully', async () => {
      prisma.client.user.findUnique.mockResolvedValue({
        onboardingChecklist: null,
      } as never);

      const state = await service.getState(USER_ID, STUDIO_ID);

      expect(state.tourCompleted).toBe(false);
      expect(state.checklistDismissed).toBe(false);
    });

    it('handles missing user gracefully', async () => {
      prisma.client.user.findUnique.mockResolvedValue(null as never);

      const state = await service.getState(USER_ID, STUDIO_ID);

      expect(state.tourCompleted).toBe(false);
      expect(state.checklistDismissed).toBe(false);
    });

    it('fetches building ids with studioId filter', async () => {
      await service.getState(USER_ID, STUDIO_ID);

      expect(prisma.client.building.findMany).toHaveBeenCalledWith({
        where: { studioId: STUDIO_ID },
        select: { id: true },
      });
    });

    it('queries units with nested studio filter', async () => {
      await service.getState(USER_ID, STUDIO_ID);

      expect(prisma.client.unit.count).toHaveBeenCalledWith({
        where: { building: { studioId: STUDIO_ID } },
      });
    });

    it('queries condomini with building ids filter', async () => {
      await service.getState(USER_ID, STUDIO_ID);

      expect(prisma.client.condomino.count).toHaveBeenCalledWith({
        where: { buildingId: { in: ['b1', 'b2'] } },
      });
    });
  });

  describe('completeTour', () => {
    it('updates onboardingChecklist with tourCompleted true', async () => {
      await service.completeTour(USER_ID);

      expect(prisma.client.user.update).toHaveBeenCalledWith({
        where: { id: USER_ID },
        data: { onboardingChecklist: { tourCompleted: true } },
      });
    });

    it('preserves existing checklist values', async () => {
      prisma.client.user.findUnique.mockResolvedValue({
        onboardingChecklist: { checklistDismissed: true },
      } as never);

      await service.completeTour(USER_ID);

      expect(prisma.client.user.update).toHaveBeenCalledWith({
        where: { id: USER_ID },
        data: {
          onboardingChecklist: { checklistDismissed: true, tourCompleted: true },
        },
      });
    });
  });

  describe('dismissChecklist', () => {
    it('updates onboardingChecklist with checklistDismissed true', async () => {
      await service.dismissChecklist(USER_ID);

      expect(prisma.client.user.update).toHaveBeenCalledWith({
        where: { id: USER_ID },
        data: { onboardingChecklist: { checklistDismissed: true } },
      });
    });

    it('preserves existing checklist values', async () => {
      prisma.client.user.findUnique.mockResolvedValue({
        onboardingChecklist: { tourCompleted: true },
      } as never);

      await service.dismissChecklist(USER_ID);

      expect(prisma.client.user.update).toHaveBeenCalledWith({
        where: { id: USER_ID },
        data: {
          onboardingChecklist: { tourCompleted: true, checklistDismissed: true },
        },
      });
    });
  });
});
