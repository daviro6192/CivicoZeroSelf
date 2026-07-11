jest.mock('../../email/templates/render', () => ({
  renderStaffInvite: jest.fn(() => Promise.resolve('<html>invite</html>')),
  renderStaffDisabled: jest.fn(() => Promise.resolve('<html>disabled</html>')),
}));

jest.mock('../../email/studio-info.helper', () => ({
  loadStudioFooterInfo: jest.fn(() => Promise.resolve({ name: 'Studio Test' })),
}));

import { NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { StudioService } from '../studio.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(() => Promise.resolve('hashed')),
}));

function createMocks() {
  return {
    prisma: {
      client: {
        studio: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'st1', name: 'Studio', plan: { name: 'Pro', maxStaff: 5 } })),
          update: jest.fn(() => Promise.resolve()),
        },
        user: {
          findUnique: jest.fn(() => Promise.resolve(null)),
          findMany: jest.fn(() => Promise.resolve([])),
          create: jest.fn((args: any) => Promise.resolve({ id: 'u2', ...args.data })),
          update: jest.fn(() => Promise.resolve()),
          count: jest.fn(() => Promise.resolve(1)),
        },
        smtpConfig: {
          findUnique: jest.fn(() => Promise.resolve(null)),
          upsert: jest.fn((args: any) => Promise.resolve({ studioId: 'st1', ...args.create })),
        },
      },
    },
  };
}

describe('StudioService', () => {
  let service: StudioService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const configService = {
      get: jest.fn(() => 'http://localhost:3001'),
      getOrThrow: jest.fn(() => 'http://localhost:3001'),
    };
    const emailQueueService = { enqueue: jest.fn(() => Promise.resolve('job-1')) };
    const condominiService = { create: jest.fn(), invite: jest.fn() };
    service = new StudioService(
      mocks.prisma as any,
      configService as any,
      emailQueueService as any,
      condominiService as any,
    );
  });

  describe('getStudio', () => {
    it('returns studio with plan name', async () => {
      const result = await service.getStudio('st1');
      expect(result).toHaveProperty('plan', 'Pro');
    });

    it('throws NotFoundException when studio not found', async () => {
      (mocks.prisma.client.studio.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.getStudio('bad')).rejects.toThrow(NotFoundException);
    });
  });

  describe('inviteStaff', () => {
    it('creates staff user with activation token', async () => {
      const result = await service.inviteStaff('st1', {
        email: 'new@staff.com',
        firstName: 'New',
        lastName: 'Staff',
      });
      expect(result).toHaveProperty('role', 'staff');
      expect(mocks.prisma.client.user.create).toHaveBeenCalled();
    });

    it('throws ConflictException on duplicate email', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({ id: 'existing' });
      await expect(
        service.inviteStaff('st1', { email: 'dup@staff.com', firstName: 'A', lastName: 'B' }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ForbiddenException when staff limit reached', async () => {
      (mocks.prisma.client.user.count as jest.Mock).mockResolvedValue(5);
      await expect(
        service.inviteStaff('st1', { email: 'new@staff.com', firstName: 'A', lastName: 'B' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('removeStaff', () => {
    it('deactivates staff user', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u2',
        studioId: 'st1',
        role: 'staff',
      });
      await service.removeStaff('st1', 'u2');
      expect(mocks.prisma.client.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { isActive: false } }),
      );
    });

    it('throws NotFoundException when user not in studio', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u2',
        studioId: 'other',
        role: 'staff',
      });
      await expect(service.removeStaff('st1', 'u2')).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when trying to remove admin', async () => {
      (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u2',
        studioId: 'st1',
        role: 'admin',
      });
      await expect(service.removeStaff('st1', 'u2')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateStudio', () => {
    it('passes only allowed fields to prisma', async () => {
      await service.updateStudio('st1', { name: 'New Name' });
      expect(mocks.prisma.client.studio.update).toHaveBeenCalledWith({
        where: { id: 'st1' },
        data: {
          name: 'New Name',
          city: undefined,
          address: undefined,
          phone: undefined,
          email: undefined,
          brandingConfig: undefined,
        },
      });
    });
  });

  describe('getSmtpConfig', () => {
    it('returns null when no config exists', async () => {
      const result = await service.getSmtpConfig('st1');
      expect(result).toBeNull();
    });

    it('returns config with passwordSet true and no smtpPassword', async () => {
      (mocks.prisma.client.smtpConfig.findUnique as jest.Mock).mockResolvedValue({
        id: 'cfg1',
        smtpHost: 'smtp.test.com',
        smtpPort: 587,
        smtpUser: 'user',
        smtpPassword: 'secret123',
        senderEmail: 'a@b.com',
        senderName: 'Test',
        useTls: true,
        studioId: 'st1',
        updatedAt: new Date(),
      });
      const result = await service.getSmtpConfig('st1');
      expect(result).toHaveProperty('passwordSet', true);
      expect(result).not.toHaveProperty('smtpPassword');
    });

    it('returns config with passwordSet false when password is null', async () => {
      (mocks.prisma.client.smtpConfig.findUnique as jest.Mock).mockResolvedValue({
        id: 'cfg1',
        smtpHost: 'smtp.test.com',
        smtpPort: 587,
        smtpUser: 'user',
        smtpPassword: null,
        senderEmail: 'a@b.com',
        senderName: 'Test',
        useTls: true,
        studioId: 'st1',
        updatedAt: new Date(),
      });
      const result = await service.getSmtpConfig('st1');
      expect(result).toHaveProperty('passwordSet', false);
      expect(result).not.toHaveProperty('smtpPassword');
    });
  });

  describe('updateSmtpConfig', () => {
    it('passes only allowed fields to prisma', async () => {
      await service.updateSmtpConfig('st1', { smtpHost: 'smtp.test.com', smtpPort: 587 });
      expect(mocks.prisma.client.smtpConfig.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: {
            smtpHost: 'smtp.test.com',
            smtpPort: 587,
            smtpUser: undefined,
            smtpPassword: undefined,
            senderEmail: undefined,
            senderName: undefined,
            useTls: undefined,
          },
        }),
      );
    });
  });
});
