jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { F24Scheduler } from '../f24.scheduler';

const DUE_F24 = {
  id: 'f1',
  totalAmount: 240,
  building: { id: 'b1', name: 'QA Olimpo', studioId: 'st1' },
};

function createMocks() {
  return {
    config: { get: jest.fn(() => undefined) },
    stateService: { notifyStudioAdmins: jest.fn(() => Promise.resolve()) },
    prisma: {
      client: {
        f24Model: { findMany: jest.fn(() => Promise.resolve([DUE_F24])) },
      },
    },
  };
}

describe('F24Scheduler', () => {
  let scheduler: F24Scheduler;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    scheduler = new F24Scheduler(mocks.config as never, mocks.prisma as never, mocks.stateService as never);
  });

  it('alerts the studio admins for unpaid f24 due today', async () => {
    await scheduler.handleDeadlineAlerts();
    expect(mocks.stateService.notifyStudioAdmins).toHaveBeenCalledWith(
      'st1',
      expect.objectContaining({ title: 'F24 in scadenza oggi', link: expect.stringContaining('b1') }),
    );
  });

  it('does nothing when disabled via env flag', async () => {
    (mocks.config.get as jest.Mock).mockReturnValue('false');
    await scheduler.handleDeadlineAlerts();
    expect(mocks.prisma.client.f24Model.findMany).not.toHaveBeenCalled();
  });

  it('keeps scanning when one notification fails', async () => {
    (mocks.prisma.client.f24Model.findMany as jest.Mock).mockResolvedValueOnce([
      DUE_F24,
      { ...DUE_F24, id: 'f2', building: { id: 'b2', name: 'Aurora', studioId: 'st1' } },
    ]);
    (mocks.stateService.notifyStudioAdmins as jest.Mock).mockRejectedValueOnce(new Error('down'));
    await scheduler.handleDeadlineAlerts();
    expect(mocks.stateService.notifyStudioAdmins).toHaveBeenCalledTimes(2);
  });
});
