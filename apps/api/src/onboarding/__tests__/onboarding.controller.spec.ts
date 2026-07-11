jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  OnboardingStateDto: class {},
}));

import { OnboardingController } from '../onboarding.controller';

const STATE = {
  tourCompleted: false,
  hasBuilding: true,
  hasUnit: true,
  hasCondomino: false,
  hasInvitedCondomino: false,
  hasDocument: false,
  hasConfiguredTemplates: false,
  hasExploredFinance: false,
  checklistDismissed: false,
  completedSteps: 2,
  totalSteps: 7,
};

function createMocks() {
  return {
    onboardingService: {
      getState: jest.fn(() => Promise.resolve(STATE)),
      completeTour: jest.fn(() => Promise.resolve()),
      dismissChecklist: jest.fn(() => Promise.resolve()),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('OnboardingController', () => {
  let controller: OnboardingController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new OnboardingController(mocks.onboardingService as any);
  });

  describe('getState', () => {
    it('delegates to service with userId and studioId', async () => {
      const result = await controller.getState(mockReq());

      expect(result).toEqual(STATE);
      expect(mocks.onboardingService.getState).toHaveBeenCalledWith('u1', 'st1');
    });

    it('throws when user has no studio', async () => {
      await expect(controller.getState(mockReq(null))).rejects.toThrow('No studio associated');
    });
  });

  describe('completeTour', () => {
    it('delegates to service with userId', async () => {
      await controller.completeTour(mockReq());

      expect(mocks.onboardingService.completeTour).toHaveBeenCalledWith('u1');
    });
  });

  describe('dismissChecklist', () => {
    it('delegates to service with userId', async () => {
      await controller.dismissChecklist(mockReq());

      expect(mocks.onboardingService.dismissChecklist).toHaveBeenCalledWith('u1');
    });
  });
});
