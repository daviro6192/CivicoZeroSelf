import { DelinquenciesScheduler } from '../delinquencies.scheduler';

function createMocks() {
  return {
    config: {
      get: jest.fn(() => 'true'),
    },
    ratesService: {
      calculateLateInterest: jest.fn(() => Promise.resolve(0)),
    },
    delinquenciesService: {
      recomputeForBuilding: jest.fn(() => Promise.resolve()),
      listActiveBuildings: jest.fn(() =>
        Promise.resolve([
          { id: 'b1', studioId: 'st1' },
          { id: 'b2', studioId: 'st2' },
        ]),
      ),
      notifyDueForBuilding: jest.fn(() => Promise.resolve(0)),
    },
    planFeatures: {
      hasModule: jest.fn(() => Promise.resolve(true)),
    },
  };
}

describe('DelinquenciesScheduler', () => {
  let scheduler: DelinquenciesScheduler;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    scheduler = new DelinquenciesScheduler(
      mocks.config as any,
      mocks.ratesService as any,
      mocks.delinquenciesService as any,
      mocks.planFeatures as any,
    );
  });

  describe('handleDailyRecompute', () => {
    it('iterates over all active buildings when all studios have moduleDelinquency', async () => {
      await scheduler.handleDailyRecompute();

      expect(mocks.ratesService.calculateLateInterest).toHaveBeenCalledTimes(2);
      expect(mocks.delinquenciesService.recomputeForBuilding).toHaveBeenCalledTimes(2);
    });

    it('skips buildings of studios without moduleDelinquency', async () => {
      (mocks.planFeatures.hasModule as jest.Mock).mockImplementation((studioId: string) =>
        Promise.resolve(studioId === 'st1'),
      );

      await scheduler.handleDailyRecompute();

      expect(mocks.ratesService.calculateLateInterest).toHaveBeenCalledTimes(1);
      expect(mocks.ratesService.calculateLateInterest).toHaveBeenCalledWith('b1', 'st1');
      expect(mocks.delinquenciesService.recomputeForBuilding).toHaveBeenCalledTimes(1);
      expect(mocks.delinquenciesService.recomputeForBuilding).toHaveBeenCalledWith('b1');
    });

    it('caches plan check per studio across multiple buildings of same studio', async () => {
      (mocks.delinquenciesService.listActiveBuildings as jest.Mock).mockResolvedValueOnce([
        { id: 'b1', studioId: 'st1' },
        { id: 'b2', studioId: 'st1' },
        { id: 'b3', studioId: 'st1' },
      ]);

      await scheduler.handleDailyRecompute();

      expect(mocks.planFeatures.hasModule).toHaveBeenCalledTimes(1);
    });

    it('continues with next building when one fails', async () => {
      (mocks.ratesService.calculateLateInterest as jest.Mock).mockRejectedValueOnce(new Error('boom'));

      await scheduler.handleDailyRecompute();

      expect(mocks.ratesService.calculateLateInterest).toHaveBeenCalledTimes(2);
      expect(mocks.delinquenciesService.recomputeForBuilding).toHaveBeenCalledTimes(1);
      expect(mocks.delinquenciesService.recomputeForBuilding).toHaveBeenCalledWith('b2');
    });

    it('skips execution when disabled via config', async () => {
      (mocks.config.get as jest.Mock).mockReturnValue('false');

      await scheduler.handleDailyRecompute();

      expect(mocks.delinquenciesService.listActiveBuildings).not.toHaveBeenCalled();
      expect(mocks.ratesService.calculateLateInterest).not.toHaveBeenCalled();
    });

    it('triggers notifyDueForBuilding for each allowed building', async () => {
      await scheduler.handleDailyRecompute();
      expect(mocks.delinquenciesService.notifyDueForBuilding).toHaveBeenCalledTimes(2);
      expect(mocks.delinquenciesService.notifyDueForBuilding).toHaveBeenCalledWith('b1', 'st1');
      expect(mocks.delinquenciesService.notifyDueForBuilding).toHaveBeenCalledWith('b2', 'st2');
    });

    it('does not call notifyDueForBuilding for studios without moduleDelinquency', async () => {
      (mocks.planFeatures.hasModule as jest.Mock).mockResolvedValue(false);
      await scheduler.handleDailyRecompute();
      expect(mocks.delinquenciesService.notifyDueForBuilding).not.toHaveBeenCalled();
    });
  });
});
