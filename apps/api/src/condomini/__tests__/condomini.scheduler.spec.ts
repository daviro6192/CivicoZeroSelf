jest.mock('../../email/templates/render', () => ({
  renderCondominoStale: jest.fn(() => Promise.resolve('<html>stale</html>')),
}));

import { CondominiScheduler } from '../condomini.scheduler';

function createMocks() {
  return {
    condominiService: {
      findStale: jest.fn(() => Promise.resolve([])),
    },
    emailQueue: {
      enqueue: jest.fn(() => Promise.resolve()),
    },
    config: {
      get: jest.fn((key: string) => {
        if (key === 'STALE_CHECK_ENABLED') return 'true';
        if (key === 'STALE_THRESHOLD_DAYS') return '60';
        return undefined;
      }),
    },
    prisma: {
      client: {
        user: {
          findFirst: jest.fn(() => Promise.resolve({ email: 'admin@test.it' })),
        },
      },
    },
  };
}

function makeStaleEntry(studioId: string, email: string) {
  return {
    user: { firstName: 'Mario', lastName: 'Rossi', email },
    unitCondomini: [{ unit: { building: { id: `b-${studioId}`, name: `Building ${studioId}`, studioId } } }],
  };
}

describe('CondominiScheduler', () => {
  let scheduler: CondominiScheduler;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    scheduler = new CondominiScheduler(
      mocks.condominiService as any,
      mocks.emailQueue as any,
      mocks.config as any,
      mocks.prisma as any,
    );
  });

  describe('handleStaleCheck', () => {
    it('skips execution when disabled via config', async () => {
      (mocks.config.get as jest.Mock).mockReturnValue('false');

      await scheduler.handleStaleCheck();

      expect(mocks.condominiService.findStale).not.toHaveBeenCalled();
      expect(mocks.emailQueue.enqueue).not.toHaveBeenCalled();
    });

    it('does nothing when no stale condomini found', async () => {
      await scheduler.handleStaleCheck();

      expect(mocks.condominiService.findStale).toHaveBeenCalledWith(60);
      expect(mocks.emailQueue.enqueue).not.toHaveBeenCalled();
    });

    it('sends digest email when stale condomini are found', async () => {
      const entries = [makeStaleEntry('st1', 'mario@test.it'), makeStaleEntry('st1', 'luigi@test.it')];
      (mocks.condominiService.findStale as jest.Mock).mockResolvedValue(entries);

      await scheduler.handleStaleCheck();

      expect(mocks.emailQueue.enqueue).toHaveBeenCalledTimes(1);
      expect(mocks.emailQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'admin@test.it',
          subject: expect.stringContaining('aggiornamento'),
        }),
      );
    });

    it('groups by studio and sends separate digests', async () => {
      const entries = [makeStaleEntry('st1', 'mario@test.it'), makeStaleEntry('st2', 'luigi@test.it')];
      (mocks.condominiService.findStale as jest.Mock).mockResolvedValue(entries);

      await scheduler.handleStaleCheck();

      expect(mocks.emailQueue.enqueue).toHaveBeenCalledTimes(2);
    });
  });
});
