import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { AccountsService } from '../accounts.service';
import { DEFAULT_CHART } from '../chart-of-accounts';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', fiscalYearStartMonth: 1 };

const MOCK_ACCOUNT = {
  id: 'a1',
  code: '5.01',
  name: 'Energia elettrica',
  type: 'expense',
  parentId: 'a0',
  buildingId: 'b1',
  notaIntegrativa: null,
  isActive: true,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  _count: { children: 0, journalLines: 0 },
  building: { studioId: 'st1' },
};

function createMocks() {
  const txAccount = {
    create: jest.fn(() => Promise.resolve({ id: 'parent1' })),
    createMany: jest.fn(() => Promise.resolve({ count: 5 })),
    findMany: jest.fn(() => Promise.resolve([])),
  };
  return {
    txAccount,
    prisma: {
      client: {
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        account: {
          findMany: jest.fn(() => Promise.resolve([MOCK_ACCOUNT])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_ACCOUNT)),
          findFirst: jest.fn(() => Promise.resolve(null)),
          count: jest.fn(() => Promise.resolve(0)),
          create: jest.fn(() => Promise.resolve(MOCK_ACCOUNT)),
          update: jest.fn(() => Promise.resolve(MOCK_ACCOUNT)),
        },
        $transaction: jest.fn((fn: (tx: unknown) => Promise<unknown>) => fn({ account: txAccount })),
      },
    },
  };
}

describe('AccountsService', () => {
  let service: AccountsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new AccountsService(mocks.prisma as never);
  });

  describe('list', () => {
    it('returns mapped accounts ordered by code', async () => {
      const result = await service.list('st1', { buildingId: 'b1' });
      expect(result).toHaveLength(1);
      expect(result[0]?.code).toBe('5.01');
      expect(mocks.prisma.client.account.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { code: 'asc' } }),
      );
    });

    it('throws when building belongs to another studio', async () => {
      await expect(service.list('other', { buildingId: 'b1' })).rejects.toThrow(NotFoundException);
    });

    it('filters inactive accounts by default', async () => {
      await service.list('st1', { buildingId: 'b1' });
      const args = (mocks.prisma.client.account.findMany as jest.Mock).mock.calls[0][0] as {
        where: Record<string, unknown>;
      };
      expect(args.where.isActive).toBe(true);
    });
  });

  describe('create', () => {
    const dto = { buildingId: 'b1', code: '5.13', name: 'Disinfestazione', type: 'expense' as const };

    it('creates an account', async () => {
      const result = await service.create('st1', dto);
      expect(result.id).toBe('a1');
      expect(mocks.prisma.client.account.create).toHaveBeenCalled();
    });

    it('rejects duplicate code', async () => {
      mocks.prisma.client.account.findFirst.mockResolvedValueOnce(MOCK_ACCOUNT as never);
      await expect(service.create('st1', dto)).rejects.toThrow(ConflictException);
    });

    it('rejects unknown parent', async () => {
      mocks.prisma.client.account.findUnique.mockResolvedValueOnce(null as never);
      await expect(service.create('st1', { ...dto, parentId: 'missing' })).rejects.toThrow(NotFoundException);
    });

    it('rejects parent with different type', async () => {
      mocks.prisma.client.account.findUnique.mockResolvedValueOnce({ ...MOCK_ACCOUNT, type: 'income' } as never);
      await expect(service.create('st1', { ...dto, parentId: 'a0' })).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('updates name without checking code availability', async () => {
      await service.update('a1', 'st1', { name: 'Luce' });
      expect(mocks.prisma.client.account.findFirst).not.toHaveBeenCalled();
      expect(mocks.prisma.client.account.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { name: 'Luce' } }),
      );
    });

    it('rejects code change when the code is taken', async () => {
      mocks.prisma.client.account.findFirst.mockResolvedValueOnce(MOCK_ACCOUNT as never);
      await expect(service.update('a1', 'st1', { code: '5.02' })).rejects.toThrow(ConflictException);
    });
  });

  describe('updateNota', () => {
    it('stores the nota text as json', async () => {
      await service.updateNota('a1', 'st1', { text: 'dettaglio consumi' });
      const args = (mocks.prisma.client.account.update as jest.Mock).mock.calls[0][0] as {
        data: { notaIntegrativa: unknown };
      };
      expect(args.data.notaIntegrativa).toEqual({ text: 'dettaglio consumi' });
    });

    it('clears the nota when text is empty', async () => {
      await service.updateNota('a1', 'st1', {});
      const args = (mocks.prisma.client.account.update as jest.Mock).mock.calls[0][0] as {
        data: { notaIntegrativa: unknown };
      };
      expect(args.data.notaIntegrativa).not.toEqual(expect.objectContaining({ text: expect.anything() }));
    });

    it('throws for accounts of another studio', async () => {
      await expect(service.updateNota('a1', 'other', { text: 'x' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('soft deletes an unused account', async () => {
      await service.delete('a1', 'st1');
      expect(mocks.prisma.client.account.update).toHaveBeenCalledWith({
        where: { id: 'a1' },
        data: { isActive: false },
      });
    });

    it('rejects when the account has journal lines', async () => {
      mocks.prisma.client.account.findUnique.mockResolvedValueOnce({
        ...MOCK_ACCOUNT,
        _count: { children: 0, journalLines: 2 },
      } as never);
      await expect(service.delete('a1', 'st1')).rejects.toThrow(ConflictException);
    });

    it('rejects when the account has active children', async () => {
      mocks.prisma.client.account.count.mockResolvedValueOnce(1 as never);
      await expect(service.delete('a1', 'st1')).rejects.toThrow(ConflictException);
    });
  });

  describe('seed', () => {
    it('syncs the missing defaults when the chart already exists', async () => {
      mocks.prisma.client.account.count.mockResolvedValueOnce(3 as never);
      (mocks.txAccount.findMany as jest.Mock).mockResolvedValueOnce(
        DEFAULT_CHART.map((group) => ({ id: `g-${group.code}`, code: group.code })),
      );
      await service.seed('st1', 'b1');
      expect(mocks.txAccount.create).not.toHaveBeenCalled();
      expect(mocks.txAccount.createMany).toHaveBeenCalledTimes(DEFAULT_CHART.length);
      const firstSync = (mocks.txAccount.createMany as jest.Mock).mock.calls[0][0] as {
        data: { code: string; parentId: string }[];
      };
      expect(firstSync.data.map((row) => row.code)).toEqual(DEFAULT_CHART[0]?.children.map((child) => child.code));
      expect(firstSync.data[0]?.parentId).toBe('g-1');
    });

    it('creates every default chart group with its children', async () => {
      await service.seed('st1', 'b1');
      expect(mocks.txAccount.create).toHaveBeenCalledTimes(DEFAULT_CHART.length);
      expect(mocks.txAccount.createMany).toHaveBeenCalledTimes(DEFAULT_CHART.length);
      const firstGroup = (mocks.txAccount.create as jest.Mock).mock.calls[0][0] as { data: Record<string, unknown> };
      expect(firstGroup.data.code).toBe('1');
      expect(firstGroup.data.type).toBe('asset');
    });
  });
});
