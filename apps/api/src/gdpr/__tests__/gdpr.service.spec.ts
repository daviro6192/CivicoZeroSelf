jest.mock('../../email/templates/render', () => ({
  renderGdprConsentRevoked: jest.fn(() => Promise.resolve('<html>revoked</html>')),
  renderGdprExportRequested: jest.fn(() => Promise.resolve('<html>export</html>')),
  renderGdprDeletionRequested: jest.fn(() => Promise.resolve('<html>deletion</html>')),
}));

import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { GdprService } from '../gdpr.service';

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
        consentRecord: {
          create: jest.fn((args: any) => Promise.resolve({ id: 'cr1', ...args.data })),
          findMany: jest.fn(() => Promise.resolve([])),
          findFirst: jest.fn(() => Promise.resolve(null)),
        },
        dataExportRequest: {
          create: jest.fn((args: any) => Promise.resolve({ id: 'ex1', ...args.data })),
          findFirst: jest.fn(() => Promise.resolve(null)),
          findMany: jest.fn(() => Promise.resolve([])),
        },
        deletionRequest: {
          create: jest.fn((args: any) => Promise.resolve({ id: 'del1', ...args.data })),
          findFirst: jest.fn(() => Promise.resolve(null)),
          findUnique: jest.fn(() => Promise.resolve(null)),
          findMany: jest.fn(() => Promise.resolve([])),
          delete: jest.fn(() => Promise.resolve()),
        },
        dataAccessLog: {
          create: jest.fn(() => Promise.resolve()),
          findMany: jest.fn(() => Promise.resolve([])),
          count: jest.fn(() => Promise.resolve(0)),
        },
        user: {
          findUnique: jest.fn(() => Promise.resolve({ email: 'user@test.it' })),
        },
      },
    },
    emailQueue: {
      enqueue: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('GdprService', () => {
  let service: GdprService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new GdprService(mocks.prisma as any, mocks.emailQueue as any);
  });

  describe('recordConsent', () => {
    it('creates a consent record', async () => {
      const dto = { consentType: 'privacy_policy' as const, granted: true, policyVersion: '1.0' };
      const result = await service.recordConsent('u1', dto, '1.2.3.4', 'Chrome');
      expect(result).toHaveProperty('consentType', 'privacy_policy');
      expect(mocks.prisma.client.consentRecord.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ userId: 'u1', consentType: 'privacy_policy' }),
        }),
      );
    });
  });

  describe('getConsents', () => {
    it('returns user consent records', async () => {
      const records = [{ id: 'cr1', consentType: 'privacy_policy' }];
      (mocks.prisma.client.consentRecord.findMany as jest.Mock).mockResolvedValue(records);
      const result = await service.getConsents('u1');
      expect(result).toEqual(records);
    });
  });

  describe('revokeConsent', () => {
    it('creates a revocation record', async () => {
      (mocks.prisma.client.consentRecord.findFirst as jest.Mock).mockResolvedValue({
        id: 'cr1',
        policyVersion: '1.0',
        ipAddress: '1.2.3.4',
        userAgent: 'Chrome',
      });
      const result = await service.revokeConsent('u1', 'privacy_policy');
      expect(result).toHaveProperty('granted', false);
    });

    it('throws NotFoundException when no active consent found', async () => {
      await expect(service.revokeConsent('u1', 'privacy_policy')).rejects.toThrow(NotFoundException);
    });
  });

  describe('setCookieConsent', () => {
    it('returns accepted true', async () => {
      const dto = { necessary: true, analytics: false, functional: false, marketing: false };
      const result = await service.setCookieConsent(dto as any, '1.2.3.4', 'Chrome');
      expect(result).toEqual({ accepted: true });
    });
  });

  describe('requestExport', () => {
    it('creates an export request', async () => {
      const result = await service.requestExport('u1');
      expect(result).toHaveProperty('userId', 'u1');
      expect(mocks.prisma.client.dataExportRequest.create).toHaveBeenCalled();
    });

    it('throws ConflictException if recent request exists', async () => {
      (mocks.prisma.client.dataExportRequest.findFirst as jest.Mock).mockResolvedValue({
        id: 'ex1',
        requestedAt: new Date(),
      });
      await expect(service.requestExport('u1')).rejects.toThrow(ConflictException);
    });
  });

  describe('requestDeletion', () => {
    it('creates a deletion request with grace period', async () => {
      const result = await service.requestDeletion('u1');
      expect(result).toHaveProperty('userId', 'u1');
      expect(mocks.prisma.client.deletionRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ userId: 'u1' }),
        }),
      );
    });

    it('throws ConflictException if pending request exists', async () => {
      (mocks.prisma.client.deletionRequest.findFirst as jest.Mock).mockResolvedValue({
        id: 'del1',
        completedAt: null,
      });
      await expect(service.requestDeletion('u1')).rejects.toThrow(ConflictException);
    });
  });

  describe('cancelDeletion', () => {
    it('cancels a deletion within grace period', async () => {
      const future = new Date(Date.now() + 86400000);
      (mocks.prisma.client.deletionRequest.findUnique as jest.Mock).mockResolvedValue({
        id: 'del1',
        userId: 'u1',
        graceEndsAt: future,
        completedAt: null,
      });
      const result = await service.cancelDeletion('u1', 'del1');
      expect(result).toEqual({ cancelled: true });
      expect(mocks.prisma.client.deletionRequest.delete).toHaveBeenCalledWith({ where: { id: 'del1' } });
    });

    it('throws NotFoundException when request not found', async () => {
      await expect(service.cancelDeletion('u1', 'bad')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when userId does not match', async () => {
      (mocks.prisma.client.deletionRequest.findUnique as jest.Mock).mockResolvedValue({
        id: 'del1',
        userId: 'other-user',
        completedAt: null,
      });
      await expect(service.cancelDeletion('u1', 'del1')).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when already completed', async () => {
      (mocks.prisma.client.deletionRequest.findUnique as jest.Mock).mockResolvedValue({
        id: 'del1',
        userId: 'u1',
        completedAt: new Date(),
      });
      await expect(service.cancelDeletion('u1', 'del1')).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when grace period expired', async () => {
      const past = new Date(Date.now() - 86400000);
      (mocks.prisma.client.deletionRequest.findUnique as jest.Mock).mockResolvedValue({
        id: 'del1',
        userId: 'u1',
        graceEndsAt: past,
        completedAt: null,
      });
      await expect(service.cancelDeletion('u1', 'del1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getMyRequests', () => {
    it('returns exports and deletions', async () => {
      const exports = [{ id: 'ex1' }];
      const deletions = [{ id: 'del1' }];
      (mocks.prisma.client.dataExportRequest.findMany as jest.Mock).mockResolvedValue(exports);
      (mocks.prisma.client.deletionRequest.findMany as jest.Mock).mockResolvedValue(deletions);
      const result = await service.getMyRequests('u1');
      expect(result.exports).toEqual(exports);
      expect(result.deletions).toEqual(deletions);
    });
  });

  describe('logAccess', () => {
    it('creates a data access log entry', async () => {
      await service.logAccess({ userId: 'u1', action: 'read', resource: '/api/condomini/1', ip: '1.2.3.4' });
      expect(mocks.prisma.client.dataAccessLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ userId: 'u1', action: 'read', resource: '/api/condomini/1' }),
        }),
      );
    });
  });

  describe('getAccessLogs', () => {
    it('returns paginated access logs', async () => {
      const logs = [{ id: 'log1', action: 'read' }];
      (mocks.prisma.client.dataAccessLog.findMany as jest.Mock).mockResolvedValue(logs);
      (mocks.prisma.client.dataAccessLog.count as jest.Mock).mockResolvedValue(1);
      const result = await service.getAccessLogs('u1', { page: 1, limit: 20 } as any);
      expect(result.data).toEqual(logs);
      expect(result.meta).toHaveProperty('total', 1);
    });
  });
});
