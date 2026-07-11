import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PlansService } from '../plans.service';

const MOCK_PLAN = {
  id: 'p1',
  name: 'Pro',
  price: { toNumber: () => 29 } as any,
  period: 'month',
  isPublic: true,
  isDefault: false,
  stripeProductId: null,
  stripePriceId: null,
  maxBuildings: 5,
  maxSessions: 3,
  maxStaff: 2,
  maxStorageMb: 500,
  moduleFinance: true,
  moduleDelinquency: false,
  moduleAssemblies: false,
  moduleAi: false,
  moduleCommunications: false,
  moduleTicketing: false,
  moduleSmtpCustom: false,
  aiDocumentAnalysis: 0,
  aiBankParsing: 0,
  aiBalanceSummary: 0,
  aiPreventivoSummary: 0,
  aiBulkImport: 0,
  aiBalanceImport: 0,
  aiEntityExtraction: 0,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

function createMocks() {
  return {
    prisma: {
      client: {
        plan: {
          findMany: jest.fn(() => Promise.resolve([MOCK_PLAN])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_PLAN)),
          create: jest.fn((args: any) => Promise.resolve({ ...MOCK_PLAN, ...args.data, createdAt: new Date() })),
          update: jest.fn((args: any) => Promise.resolve({ ...MOCK_PLAN, ...args.data })),
          delete: jest.fn(() => Promise.resolve(MOCK_PLAN)),
        },
        studio: {
          count: jest.fn(() => Promise.resolve(0)),
        },
      },
    },
  };
}

describe('PlansService', () => {
  let service: PlansService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const planFeatures = {
      invalidate: jest.fn(() => Promise.resolve()),
      invalidateByPlan: jest.fn(() => Promise.resolve()),
    };
    service = new PlansService(mocks.prisma as any, planFeatures as any);
  });

  describe('listPublic', () => {
    it('returns only public plans', async () => {
      const result = await service.listPublic();
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('name', 'Pro');
      expect(mocks.prisma.client.plan.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { isPublic: true } }),
      );
    });

    it('returns empty array when no plans exist', async () => {
      (mocks.prisma.client.plan.findMany as jest.Mock).mockResolvedValue([]);
      const result = await service.listPublic();
      expect(result).toHaveLength(0);
    });
  });

  describe('listAll', () => {
    it('returns all plans', async () => {
      const result = await service.listAll();
      expect(result).toHaveLength(1);
      expect(mocks.prisma.client.plan.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { price: 'asc' } }),
      );
    });
  });

  describe('create', () => {
    it('creates a plan with config fields', async () => {
      const dto = {
        name: 'Enterprise',
        price: 99,
        period: 'year' as const,
        isPublic: true,
        isDefault: false,
        config: {
          maxBuildings: 100,
          maxSessions: 10,
          maxStaff: 50,
          maxStorageMb: 5000,
          maxCondomini: 999,
          maxUnits: 999,
          maxAssembliesPerYear: 99,
          maxMaintenancesPerMonth: 99,
          maxSuppliers: 99,
          maxCommunicationsPerMonth: 99,
          maxTemplates: 99,
          moduleFinance: true,
          moduleDelinquency: true,
          moduleAssemblies: true,
          moduleAi: true,
          moduleCommunications: true,
          moduleTicketing: true,
          moduleSmtpCustom: true,
          aiDocumentAnalysis: 100,
          aiBankParsing: 50,
          aiBalanceSummary: 50,
          aiPreventivoSummary: 50,
          aiBulkImport: 20,
          aiBalanceImport: 10,
          aiEntityExtraction: 10,
        },
      };
      const result = await service.create(dto);
      expect(result).toHaveProperty('id');
      expect(mocks.prisma.client.plan.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Enterprise',
            maxBuildings: 100,
          }),
        }),
      );
    });
  });

  describe('update', () => {
    it('updates plan fields', async () => {
      const result = await service.update('p1', { name: 'Premium' });
      expect(result).toHaveProperty('id');
      expect(mocks.prisma.client.plan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'p1' },
          data: { name: 'Premium' },
        }),
      );
    });

    it('spreads config fields into data', async () => {
      await service.update('p1', {
        config: { maxBuildings: 10 } as any,
      });
      expect(mocks.prisma.client.plan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ maxBuildings: 10 }),
        }),
      );
    });

    it('throws NotFoundException for nonexistent plan', async () => {
      (mocks.prisma.client.plan.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.update('bad', { name: 'X' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes plan when not in use', async () => {
      await service.remove('p1');
      expect(mocks.prisma.client.plan.delete).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'p1' } }));
    });

    it('throws BadRequestException when plan is in use', async () => {
      (mocks.prisma.client.studio.count as jest.Mock).mockResolvedValue(3);
      await expect(service.remove('p1')).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException for nonexistent plan', async () => {
      (mocks.prisma.client.plan.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.remove('bad')).rejects.toThrow(NotFoundException);
    });
  });
});
