jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  StudioDashboardDto: class {},
  BuildingDashboardDto: class {},
}));

import { DashboardController } from '../dashboard.controller';

const STUDIO_DASHBOARD = {
  buildingsCount: 2,
  condominiCount: 20,
  openTickets: 5,
  totalDelinquency: 4200,
  totalBalance: 85000,
  balanceTrend: [],
  recentTickets: [],
  upcomingAssemblies: [],
};

const BUILDING_DASHBOARD = {
  buildingId: 'b1',
  unitsCount: 12,
  condominiCount: 18,
  balance: 15000,
  delinquencyTotal: 2000,
  openTickets: 3,
  activeMaintenances: 1,
  nextAssemblyDate: '2026-05-10',
  nextAssemblyTitle: 'Assemblea ordinaria',
};

function createMocks() {
  return {
    dashboardService: {
      getStudioDashboard: jest.fn(() => Promise.resolve(STUDIO_DASHBOARD)),
      getBuildingDashboard: jest.fn(() => Promise.resolve(BUILDING_DASHBOARD)),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('DashboardController', () => {
  let controller: DashboardController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new DashboardController(mocks.dashboardService as any);
  });

  describe('getStudioDashboard', () => {
    it('delegates to service with studioId', async () => {
      const result = await controller.getStudioDashboard(mockReq());

      expect(result).toEqual(STUDIO_DASHBOARD);
      expect(mocks.dashboardService.getStudioDashboard).toHaveBeenCalledWith('st1');
    });

    it('throws when user has no studio', async () => {
      await expect(controller.getStudioDashboard(mockReq(null))).rejects.toThrow('No studio associated');
    });
  });

  describe('getBuildingDashboard', () => {
    it('delegates to service with buildingId and studioId', async () => {
      const result = await controller.getBuildingDashboard(mockReq(), 'b1');

      expect(result).toEqual(BUILDING_DASHBOARD);
      expect(mocks.dashboardService.getBuildingDashboard).toHaveBeenCalledWith('b1', 'st1');
    });

    it('throws when user has no studio', async () => {
      await expect(controller.getBuildingDashboard(mockReq(null), 'b1')).rejects.toThrow('No studio associated');
    });
  });
});
