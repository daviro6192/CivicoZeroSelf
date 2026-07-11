import { NotFoundException, ConflictException } from '@nestjs/common';
import { LegalService } from '../legal.service';

jest.mock('@civicozero/shared', () => ({
  paginateQuery: jest.fn((q: any) => ({
    skip: ((q.page ?? 1) - 1) * (q.limit ?? 20),
    take: q.limit ?? 20,
    orderBy: { createdAt: 'desc' },
  })),
  buildPaginationMeta: jest.fn((total: number, q: any) => ({
    page: q.page ?? 1,
    limit: q.limit ?? 20,
    total,
    totalPages: Math.ceil(total / (q.limit ?? 20)),
  })),
}));

function createMocks() {
  return {
    prisma: {
      client: {
        legalDocument: {
          findMany: jest.fn(() => Promise.resolve([])),
          findFirst: jest.fn(() => Promise.resolve(null)),
          findUnique: jest.fn(() => Promise.resolve(null)),
          create: jest.fn((args: any) => Promise.resolve({ id: 'ld1', ...args.data })),
          update: jest.fn((args: any) => Promise.resolve({ id: 'ld1', ...args.data })),
          delete: jest.fn(() => Promise.resolve()),
          count: jest.fn(() => Promise.resolve(0)),
        },
      },
    },
  };
}

describe('LegalService', () => {
  let service: LegalService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new LegalService(mocks.prisma as any);
  });

  describe('list', () => {
    it('returns paginated documents', async () => {
      const docs = [{ id: 'ld1', type: 'privacy_policy', version: '1.0' }];
      (mocks.prisma.client.legalDocument.findMany as jest.Mock).mockResolvedValue(docs);
      (mocks.prisma.client.legalDocument.count as jest.Mock).mockResolvedValue(1);
      const result = await service.list({ page: 1, limit: 20 } as any);
      expect(result.data).toEqual(docs);
      expect(result.meta).toHaveProperty('total', 1);
    });

    it('filters by type', async () => {
      (mocks.prisma.client.legalDocument.findMany as jest.Mock).mockResolvedValue([]);
      (mocks.prisma.client.legalDocument.count as jest.Mock).mockResolvedValue(0);
      await service.list({ type: 'privacy_policy', page: 1, limit: 20 } as any);
      expect(mocks.prisma.client.legalDocument.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { type: 'privacy_policy' } }),
      );
    });
  });

  describe('getLatest', () => {
    it('returns latest document of type', async () => {
      const doc = { id: 'ld1', type: 'privacy_policy', version: '2.0' };
      (mocks.prisma.client.legalDocument.findFirst as jest.Mock).mockResolvedValue(doc);
      const result = await service.getLatest('privacy_policy');
      expect(result).toEqual(doc);
    });

    it('throws NotFoundException when none found', async () => {
      await expect(service.getLatest('privacy_policy')).rejects.toThrow(NotFoundException);
    });
  });

  describe('get', () => {
    it('returns document by id', async () => {
      const doc = { id: 'ld1', type: 'privacy_policy' };
      (mocks.prisma.client.legalDocument.findUnique as jest.Mock).mockResolvedValue(doc);
      const result = await service.get('ld1');
      expect(result).toEqual(doc);
    });

    it('throws NotFoundException when not found', async () => {
      await expect(service.get('bad')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates a new document version', async () => {
      const result = await service.create({
        type: 'privacy_policy',
        version: '1.0',
        content: '<h1>Privacy</h1>',
      } as any);
      expect(result).toHaveProperty('type', 'privacy_policy');
      expect(mocks.prisma.client.legalDocument.create).toHaveBeenCalled();
    });

    it('throws ConflictException on duplicate type+version', async () => {
      (mocks.prisma.client.legalDocument.findUnique as jest.Mock).mockResolvedValue({ id: 'existing' });
      await expect(service.create({ type: 'privacy_policy', version: '1.0', content: 'X' } as any)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('update', () => {
    it('updates document content', async () => {
      (mocks.prisma.client.legalDocument.findUnique as jest.Mock).mockResolvedValue({ id: 'ld1' });
      const result = await service.update('ld1', { content: 'Updated' } as any);
      expect(mocks.prisma.client.legalDocument.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'ld1' },
          data: expect.objectContaining({ content: 'Updated' }),
        }),
      );
      expect(result).toHaveProperty('content', 'Updated');
    });

    it('throws NotFoundException when document not found', async () => {
      await expect(service.update('bad', { content: 'X' } as any)).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('deletes document', async () => {
      (mocks.prisma.client.legalDocument.findUnique as jest.Mock).mockResolvedValue({ id: 'ld1' });
      await service.delete('ld1');
      expect(mocks.prisma.client.legalDocument.delete).toHaveBeenCalledWith({ where: { id: 'ld1' } });
    });

    it('throws NotFoundException when document not found', async () => {
      await expect(service.delete('bad')).rejects.toThrow(NotFoundException);
    });
  });
});
