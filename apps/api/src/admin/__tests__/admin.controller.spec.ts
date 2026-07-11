jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  EmailQueueStatsDto: class {},
  EmailJobResponseDto: class {},
  AdminAiUsageDto: class {},
  AdminAiUsageQueryDto: class {},
  AiQueueStatsDto: class {},
  AiQueueJobDto: class {},
  AdminSubscriptionDto: class {},
  AdminPaymentDto: class {},
  SystemMetricsResponseDto: class {},
  AdminActivityLogDto: class {},
  AdminActivityLogQueryDto: class {},
  AiQuotaOverrideDto: class {},
  AiQuotaOverrideResponseDto: class {},
}));

import { AdminController } from '../admin.controller';

function createMocks() {
  return {
    adminService: {
      getEmailQueueStats: jest.fn(() => Promise.resolve({ queued: 1, processing: 0, sent: 10, failed: 2, dead: 0 })),
      getEmailQueueStatsByStudio: jest.fn(() => Promise.resolve({ st1: { queued: 0, sent: 10, failed: 0 } })),
      listEmailQueueJobs: jest.fn(() => Promise.resolve([])),
      listSubscriptions: jest.fn(() => Promise.resolve([])),
      listPayments: jest.fn(() => Promise.resolve([])),
      getStudio: jest.fn(() => Promise.resolve({ id: 'st1' })),
      resetStudioAdminPassword: jest.fn(() => Promise.resolve()),
      listActivityLog: jest.fn(() => Promise.resolve([])),
    },
    metricsService: {
      getSystemMetrics: jest.fn(() => Promise.resolve({})),
    },
    aiService: {
      listAiUsage: jest.fn(() => Promise.resolve([])),
      getAiQueueStats: jest.fn(() => Promise.resolve({ queued: 0, processing: 0, completed: 0, failed: 0, dead: 0 })),
      listAiQueueJobs: jest.fn(() => Promise.resolve([])),
      createAiQuotaOverride: jest.fn(() => Promise.resolve({ id: 'ovr1' })),
    },
  };
}

describe('AdminController', () => {
  let controller: AdminController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const impersonateService = { impersonateStudio: jest.fn() };
    controller = new AdminController(
      mocks.adminService as any,
      mocks.metricsService as any,
      mocks.aiService as any,
      impersonateService as any,
    );
  });

  it('getEmailQueueStats delegates to service', async () => {
    const result = await controller.getEmailQueueStats();
    expect(result).toEqual({ queued: 1, processing: 0, sent: 10, failed: 2, dead: 0 });
  });

  it('getEmailQueueStatsByStudio delegates to service', async () => {
    const result = await controller.getEmailQueueStatsByStudio();
    expect(result).toHaveProperty('st1');
  });

  it('listAiUsage forwards month query to ai service', async () => {
    await controller.listAiUsage({ month: '2026-04' });
    expect(mocks.aiService.listAiUsage).toHaveBeenCalledWith('2026-04');
  });

  it('listAiUsage works without month', async () => {
    await controller.listAiUsage({});
    expect(mocks.aiService.listAiUsage).toHaveBeenCalledWith(undefined);
  });

  it('listEmailQueueJobs delegates to service', async () => {
    await controller.listEmailQueueJobs();
    expect(mocks.adminService.listEmailQueueJobs).toHaveBeenCalled();
  });

  it('getAiQueueStats delegates to ai service', async () => {
    await controller.getAiQueueStats();
    expect(mocks.aiService.getAiQueueStats).toHaveBeenCalled();
  });

  it('listAiQueueJobs delegates to ai service', async () => {
    await controller.listAiQueueJobs();
    expect(mocks.aiService.listAiQueueJobs).toHaveBeenCalled();
  });

  it('listSubscriptions delegates to service', async () => {
    await controller.listSubscriptions();
    expect(mocks.adminService.listSubscriptions).toHaveBeenCalled();
  });

  it('listPayments delegates to service', async () => {
    await controller.listPayments();
    expect(mocks.adminService.listPayments).toHaveBeenCalled();
  });

  it('getSystemMetrics delegates to metrics service', async () => {
    await controller.getSystemMetrics();
    expect(mocks.metricsService.getSystemMetrics).toHaveBeenCalled();
  });

  it('getStudio delegates to service with id', async () => {
    await controller.getStudio('st1');
    expect(mocks.adminService.getStudio).toHaveBeenCalledWith('st1');
  });

  it('resetStudioAdminPassword delegates and returns message', async () => {
    const result = await controller.resetStudioAdminPassword('st1');
    expect(mocks.adminService.resetStudioAdminPassword).toHaveBeenCalledWith('st1');
    expect(result).toEqual({ message: 'Password reset email sent' });
  });

  it('listActivityLog forwards limit query', async () => {
    await controller.listActivityLog({ limit: 10 });
    expect(mocks.adminService.listActivityLog).toHaveBeenCalledWith(10);
  });

  it('createAiQuotaOverride passes user id from request to ai service', async () => {
    const req = { user: { id: 'admin-1' } } as any;
    const dto = { operationType: 'documentAnalysis', newQuota: 200 } as any;
    await controller.createAiQuotaOverride('st1', dto, req);
    expect(mocks.aiService.createAiQuotaOverride).toHaveBeenCalledWith('st1', dto, 'admin-1');
  });
});
