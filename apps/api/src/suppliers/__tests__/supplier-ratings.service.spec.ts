import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { SupplierRatingsService } from '../supplier-ratings.service';

function createMocks() {
  const prisma = {
    client: {
      supplier: {
        findUnique: jest.fn(() => Promise.resolve({ id: 's1', studioId: 'st1', userId: 'u-supplier' })),
        findFirst: jest.fn(() => Promise.resolve({ id: 's1' })),
        update: jest.fn(() => Promise.resolve()),
      },
      supplierRating: {
        upsert: jest.fn(() => Promise.resolve({ id: 'r1' })),
        deleteMany: jest.fn(() => Promise.resolve({ count: 1 })),
        findUnique: jest.fn(() => Promise.resolve(null)),
        findMany: jest.fn(() => Promise.resolve([])),
        groupBy: jest.fn(() => Promise.resolve([])),
        aggregate: jest.fn(() => Promise.resolve({ _avg: { score: 4 }, _count: { _all: 2 } })),
      },
      condomino: {
        findMany: jest.fn(() => Promise.resolve([{ buildingId: 'b1' }])),
      },
      maintenance: {
        findFirst: jest.fn(() => Promise.resolve({ id: 'm1' })),
      },
    },
  };
  return { prisma };
}

describe('SupplierRatingsService', () => {
  let service: SupplierRatingsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new SupplierRatingsService(mocks.prisma as any);
  });

  it('throws NotFoundException for unknown supplier', async () => {
    (mocks.prisma.client.supplier.findUnique as jest.Mock).mockResolvedValueOnce(null);
    await expect(service.getRatings('s1', { id: 'u1', role: 'admin', studioId: 'st1' } as any)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('admin sees full items list', async () => {
    (mocks.prisma.client.supplierRating.findMany as jest.Mock).mockResolvedValueOnce([
      {
        id: 'r1',
        userId: 'u-x',
        score: 5,
        createdAt: new Date('2026-04-01'),
        updatedAt: new Date('2026-04-02'),
        user: { id: 'u-x', firstName: 'A', lastName: 'B', role: 'staff' },
      },
    ]);
    const res = await service.getRatings('s1', { id: 'admin', role: 'admin', studioId: 'st1' } as any);
    expect(res.items).toHaveLength(1);
    expect(res.canVote).toBe(true);
  });

  it('condomino sees no items, only own', async () => {
    const res = await service.getRatings('s1', { id: 'cond', role: 'condomino', studioId: 'st1' } as any);
    expect(res.items).toBeUndefined();
    expect(res.canVote).toBe(true);
  });

  it('rejects condomino voting if no completed maintenance for supplier on building', async () => {
    (mocks.prisma.client.maintenance.findFirst as jest.Mock).mockResolvedValueOnce(null);
    await expect(
      service.upsertOwnRating('s1', { id: 'cond', role: 'condomino', studioId: 'st1' } as any, { score: 4 }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows condomino voting when there is a completed maintenance for supplier on their building', async () => {
    (mocks.prisma.client.maintenance.findFirst as jest.Mock).mockResolvedValueOnce({ id: 'm1' });
    await service.upsertOwnRating('s1', { id: 'cond', role: 'condomino', studioId: 'st1' } as any, { score: 4 });
    expect(mocks.prisma.client.supplierRating.upsert).toHaveBeenCalled();
  });

  it('canVote is false for condomino without any completed maintenance', async () => {
    (mocks.prisma.client.maintenance.findFirst as jest.Mock).mockResolvedValueOnce(null);
    const res = await service.getRatings('s1', { id: 'cond', role: 'condomino', studioId: 'st1' } as any);
    expect(res.canVote).toBe(false);
  });

  it('rejects invalid score', async () => {
    await expect(
      service.upsertOwnRating('s1', { id: 'admin', role: 'admin', studioId: 'st1' } as any, { score: 6 }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('upserts own rating and recomputes', async () => {
    await service.upsertOwnRating('s1', { id: 'admin', role: 'admin', studioId: 'st1' } as any, { score: 4 });
    expect(mocks.prisma.client.supplierRating.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: expect.objectContaining({ score: 4 }) }),
    );
    expect(mocks.prisma.client.supplier.update).toHaveBeenCalled();
  });

  it('deletes own rating and recomputes', async () => {
    await service.deleteOwnRating('s1', { id: 'admin', role: 'admin', studioId: 'st1' } as any);
    expect(mocks.prisma.client.supplierRating.deleteMany).toHaveBeenCalled();
    expect(mocks.prisma.client.supplier.update).toHaveBeenCalled();
  });
});
