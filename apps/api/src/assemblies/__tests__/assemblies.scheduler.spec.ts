jest.mock('../../email/templates/render', () => ({
  renderAssemblyUpdate: jest.fn(() => Promise.resolve('<html>reminder</html>')),
}));

import { AssembliesScheduler } from '../assemblies.scheduler';

const DAY_MS = 24 * 60 * 60 * 1000;

function makeAssembly(daysOut: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setTime(date.getTime() + daysOut * DAY_MS);
  return {
    id: 'a1',
    title: 'Assemblea ordinaria',
    date,
    time: '18:00',
    location: 'Sala condominiale',
    building: { studioId: 'st1', name: 'Aurora' },
    participants: [{ condominoId: 'c1' }, { condominoId: 'c2' }],
  };
}

function createMocks() {
  return {
    prisma: {
      client: {
        assembly: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
        condomino: {
          findUnique: jest.fn(() => Promise.resolve({ user: { id: 'u1', email: 'cond@test.it' } })),
        },
        emailJob: {
          findFirst: jest.fn(() => Promise.resolve(null)),
        },
      },
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('AssembliesScheduler', () => {
  it('sends reminders for 7gg and 1gg windows', async () => {
    const mocks = createMocks();
    (mocks.prisma.client.assembly.findMany as jest.Mock)
      .mockResolvedValueOnce([makeAssembly(7)])
      .mockResolvedValueOnce([makeAssembly(1)]);

    const scheduler = new AssembliesScheduler(mocks.prisma as never, mocks.transactionalEmail as never);
    await scheduler.sendReminders();

    expect(mocks.transactionalEmail.send).toHaveBeenCalledTimes(4); // 2 participants * 2 windows
  });

  it('does nothing when no assemblies match', async () => {
    const mocks = createMocks();
    const scheduler = new AssembliesScheduler(mocks.prisma as never, mocks.transactionalEmail as never);
    await scheduler.sendReminders();
    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });

  it('skips participants when reminder for the same window already exists', async () => {
    const mocks = createMocks();
    (mocks.prisma.client.assembly.findMany as jest.Mock)
      .mockResolvedValueOnce([makeAssembly(7)])
      .mockResolvedValueOnce([]);
    (mocks.prisma.client.emailJob.findFirst as jest.Mock).mockResolvedValue({ id: 'existing-job' });

    const scheduler = new AssembliesScheduler(mocks.prisma as never, mocks.transactionalEmail as never);
    await scheduler.sendReminders();

    expect(mocks.prisma.client.emailJob.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          entityType: 'assembly',
          templateSlug: 'assembly_reminder_7d',
        }),
      }),
    );
    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });
});
