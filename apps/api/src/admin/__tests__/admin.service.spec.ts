import { AdminService } from '../admin.service';

const MOCK_STUDIO = {
  id: 'st1',
  name: 'Studio Rossi',
  city: 'Milano',
  plan: { name: 'Pro' },
  buildings: [{ id: 'b1' }, { id: 'b2' }],
  users: [
    { id: 'u1', role: 'admin' },
    { id: 'u2', role: 'staff' },
    { id: 'u3', role: 'condomino' },
    { id: 'u4', role: 'condomino' },
  ],
  subscriptions: [{ status: 'active' }],
  createdAt: new Date('2026-01-01'),
};

function createMocks() {
  return {
    prisma: {
      client: {
        emailJob: {
          groupBy: jest.fn(() => Promise.resolve([])),
          findMany: jest.fn(() => Promise.resolve([])),
        },
        aiJob: {
          groupBy: jest.fn(() => Promise.resolve([])),
          findMany: jest.fn(() => Promise.resolve([])),
        },
        studio: {
          findMany: jest.fn(() => Promise.resolve([MOCK_STUDIO])),
          findUnique: jest.fn(() => Promise.resolve({ ...MOCK_STUDIO, ...MOCK_STUDIO })),
          count: jest.fn(() => Promise.resolve(5)),
        },
        user: {
          count: jest.fn(() => Promise.resolve(25)),
          findFirst: jest.fn(() => Promise.resolve({ email: 'admin@studio.it' })),
        },
        building: {
          count: jest.fn(() => Promise.resolve(40)),
        },
        subscription: {
          count: jest.fn(() => Promise.resolve(4)),
          findMany: jest.fn(() => Promise.resolve([])),
        },
        payment: {
          aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: 150000 } })),
          findMany: jest.fn(() => Promise.resolve([])),
        },
        $queryRaw: jest.fn(() => Promise.resolve([{ '?column?': 1 }])),
        adminActivityLog: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
        aiQuotaOverride: {
          create: jest.fn(),
        },
      },
    },
  };
}

const MOCK_STUDIO_AI = {
  id: 'st1',
  name: 'Studio Rossi',
  plan: { name: 'Pro' },
  aiUsages: [
    { used: 30, limit: 50, tokensUsed: 1200 },
    { used: 12, limit: 45, tokensUsed: 800 },
  ],
};

describe('AdminService', () => {
  let service: AdminService;
  let mocks: ReturnType<typeof createMocks>;

  let auth: { forgotPassword: jest.Mock };

  beforeEach(() => {
    mocks = createMocks();
    auth = { forgotPassword: jest.fn(() => Promise.resolve()) };
    service = new AdminService(mocks.prisma as any, auth as any);
  });

  describe('getEmailQueueStats', () => {
    it('returns aggregated stats', async () => {
      (mocks.prisma.client.emailJob.groupBy as jest.Mock).mockResolvedValue([
        { status: 'sent', _count: 100 },
        { status: 'failed', _count: 5 },
        { status: 'queued', _count: 2 },
      ]);
      const result = await service.getEmailQueueStats();
      expect(result).toEqual({ queued: 2, processing: 0, sent: 100, failed: 5, dead: 0 });
    });

    it('returns all zeros when no jobs', async () => {
      const result = await service.getEmailQueueStats();
      expect(result).toEqual({ queued: 0, processing: 0, sent: 0, failed: 0, dead: 0 });
    });
  });

  describe('listStudios', () => {
    it('returns studios with counts', async () => {
      const result = await service.listStudios();
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        id: 'st1',
        name: 'Studio Rossi',
        plan: 'Pro',
        buildingsCount: 2,
        condominiCount: 2,
        staffCount: 2,
        subscriptionStatus: 'active',
      });
    });

    it('returns empty city when null', async () => {
      (mocks.prisma.client.studio.findMany as jest.Mock).mockResolvedValue([{ ...MOCK_STUDIO, city: null }]);
      const result = await service.listStudios();
      expect(result[0]).toHaveProperty('city', '');
    });

    it('returns undefined subscription when none active', async () => {
      (mocks.prisma.client.studio.findMany as jest.Mock).mockResolvedValue([{ ...MOCK_STUDIO, subscriptions: [] }]);
      const result = await service.listStudios();
      expect(result).toHaveLength(1);
    });
  });

  describe('getDashboard', () => {
    it('returns aggregated dashboard stats', async () => {
      const result = await service.getDashboard();
      expect(result).toEqual({
        totalStudios: 5,
        totalUsers: 25,
        totalBuildings: 40,
        activeSubscriptions: 4,
        revenue: 150000,
      });
    });

    it('returns zero revenue when no payments', async () => {
      (mocks.prisma.client.payment.aggregate as jest.Mock).mockResolvedValue({
        _sum: { amount: null },
      });
      const result = await service.getDashboard();
      expect(result.revenue).toBe(0);
    });
  });

  describe('listEmailQueueJobs', () => {
    it('returns mapped email jobs', async () => {
      (mocks.prisma.client.emailJob.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'e1',
          recipientEmail: 'a@b.it',
          templateSlug: 'welcome',
          status: 'sent',
          attempts: 1,
          lastError: null,
          createdAt: new Date('2026-04-01T10:00:00Z'),
          sentAt: new Date('2026-04-01T10:00:05Z'),
        },
      ]);
      const result = await service.listEmailQueueJobs(5);
      expect(mocks.prisma.client.emailJob.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
        take: 5,
      });
      expect(result).toEqual([
        {
          id: 'e1',
          recipientEmail: 'a@b.it',
          templateSlug: 'welcome',
          status: 'sent',
          attempts: 1,
          lastError: undefined,
          createdAt: '2026-04-01T10:00:00.000Z',
          sentAt: '2026-04-01T10:00:05.000Z',
        },
      ]);
    });
  });

  describe('listActivityLog', () => {
    it('returns mapped activity log entries', async () => {
      (mocks.prisma.client.adminActivityLog.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'log1',
          createdAt: new Date('2026-04-15T10:00:00Z'),
          action: 'Plan updated',
          actorLabel: 'System',
          target: 'Studio Rossi -> Pro',
          type: 'info',
        },
      ]);
      const result = await service.listActivityLog(20);
      expect(mocks.prisma.client.adminActivityLog.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      expect(result).toEqual([
        {
          id: 'log1',
          timestamp: '2026-04-15T10:00:00.000Z',
          action: 'Plan updated',
          actor: 'System',
          target: 'Studio Rossi -> Pro',
          type: 'info',
        },
      ]);
    });
  });

  describe('getStudio', () => {
    it('returns studio detail', async () => {
      (mocks.prisma.client.studio.findUnique as jest.Mock).mockResolvedValue(MOCK_STUDIO);
      const result = await service.getStudio('st1');
      expect(result).toMatchObject({
        id: 'st1',
        name: 'Studio Rossi',
        plan: 'Pro',
        buildingsCount: 2,
      });
    });

    it('throws when studio not found', async () => {
      (mocks.prisma.client.studio.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.getStudio('st-missing')).rejects.toThrow('STUDIO_NOT_FOUND');
    });
  });

  describe('resetStudioAdminPassword', () => {
    it('triggers forgotPassword for studio admin', async () => {
      await service.resetStudioAdminPassword('st1');
      expect(mocks.prisma.client.user.findFirst).toHaveBeenCalledWith({
        where: { studioId: 'st1', role: 'admin' },
        select: { email: true },
      });
      expect(auth.forgotPassword).toHaveBeenCalledWith('admin@studio.it');
    });

    it('throws when admin not found', async () => {
      (mocks.prisma.client.user.findFirst as jest.Mock).mockResolvedValueOnce(null);
      await expect(service.resetStudioAdminPassword('st1')).rejects.toThrow('STUDIO_ADMIN_NOT_FOUND');
    });
  });

  describe('listSubscriptions', () => {
    it('returns subscriptions with studio name and plan price', async () => {
      (mocks.prisma.client.subscription.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'sub1',
          studioId: 'st1',
          studio: { name: 'Studio Rossi' },
          plan: { name: 'Pro', price: 29 },
          status: 'active',
          currentPeriodEnd: new Date('2026-05-01T00:00:00Z'),
        },
      ]);
      const result = await service.listSubscriptions();
      expect(result).toEqual([
        {
          id: 'sub1',
          studioId: 'st1',
          studioName: 'Studio Rossi',
          planName: 'Pro',
          status: 'active',
          currentPeriodEnd: '2026-05-01T00:00:00.000Z',
          amount: 29,
        },
      ]);
    });
  });

  describe('listPayments', () => {
    it('returns payments with studio name from joined subscription', async () => {
      (mocks.prisma.client.payment.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'p1',
          amount: 2900,
          currency: 'eur',
          status: 'paid',
          paidAt: new Date('2026-04-01T10:00:00Z'),
          stripeInvoiceId: 'INV-001',
          createdAt: new Date('2026-04-01T09:00:00Z'),
          subscription: { studio: { id: 'st1', name: 'Studio Rossi' } },
        },
      ]);
      const result = await service.listPayments();
      expect(result[0]).toMatchObject({
        id: 'p1',
        studioId: 'st1',
        studioName: 'Studio Rossi',
        amount: 2900,
        invoiceId: 'INV-001',
      });
    });
  });

  describe('getEmailQueueStatsByStudio', () => {
    it('groups stats by studioId', async () => {
      (mocks.prisma.client.emailJob.groupBy as jest.Mock).mockResolvedValue([
        { studioId: 'st1', status: 'sent', _count: 50 },
        { studioId: 'st1', status: 'failed', _count: 2 },
        { studioId: 'st2', status: 'sent', _count: 30 },
        { studioId: null, status: 'sent', _count: 10 },
      ]);
      const result = await service.getEmailQueueStatsByStudio();
      expect(result.st1).toEqual({ queued: 0, processing: 0, sent: 50, failed: 2, dead: 0 });
      expect(result.st2).toEqual({ queued: 0, processing: 0, sent: 30, failed: 0, dead: 0 });
      expect(result.system).toEqual({ queued: 0, processing: 0, sent: 10, failed: 0, dead: 0 });
    });
  });
});
