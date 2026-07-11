import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CommunicationsMessagesService } from '../communications.messages.service';

const ADMIN_USER = { id: 'u1', email: 'a@b.com', role: 'admin', studioId: 'st1', sessionId: 's1' } as any;
const CONDOMINO_USER = { id: 'c1', email: 'c@b.com', role: 'condomino', sessionId: 's2' } as any;

function createMocks(opts: { communication?: any; condomino?: any; messages?: any[]; createdMessage?: any }): {
  client: any;
} {
  return {
    client: {
      communication: {
        findUnique: jest.fn(() => Promise.resolve(opts.communication ?? null)),
      },
      condomino: {
        findMany: jest.fn(() => Promise.resolve(opts.condomino ? [opts.condomino] : [])),
      },
      communicationMessage: {
        findMany: jest.fn(() => Promise.resolve(opts.messages ?? [])),
        create: jest.fn(() => Promise.resolve(opts.createdMessage ?? null)),
      },
    },
  };
}

function buildMessageRecord(overrides: Partial<Record<string, unknown>> = {}): any {
  return {
    id: 'm1',
    communicationId: 'cm1',
    senderId: 'u1',
    body: 'ciao',
    attachmentIds: [],
    createdAt: new Date('2026-05-15T10:00:00Z'),
    sender: { firstName: 'Mario', lastName: 'Rossi', role: 'admin' },
    ...overrides,
  };
}

describe('CommunicationsMessagesService', () => {
  describe('list', () => {
    it('returns messages for admin of the studio', async () => {
      const prisma = createMocks({
        communication: { id: 'cm1', building: { studioId: 'st1' }, recipients: [] },
        messages: [buildMessageRecord()],
      });
      const service = new CommunicationsMessagesService(prisma as any);
      const result = await service.list('cm1', ADMIN_USER);
      expect(result).toHaveLength(1);
      expect(result[0]?.senderName).toBe('Mario Rossi');
      expect(result[0]?.attachmentIds).toBeUndefined();
    });

    it('throws NotFound if communication does not exist', async () => {
      const prisma = createMocks({});
      const service = new CommunicationsMessagesService(prisma as any);
      await expect(service.list('missing', ADMIN_USER)).rejects.toThrow(NotFoundException);
    });

    it('throws Forbidden for admin of another studio', async () => {
      const prisma = createMocks({
        communication: { id: 'cm1', building: { studioId: 'other' }, recipients: [] },
      });
      const service = new CommunicationsMessagesService(prisma as any);
      await expect(service.list('cm1', ADMIN_USER)).rejects.toThrow(ForbiddenException);
    });

    it('allows condomino recipient to list', async () => {
      const prisma = createMocks({
        communication: {
          id: 'cm1',
          building: { studioId: 'st1' },
          recipients: [{ condominoId: 'cond1' }],
        },
        condomino: { id: 'cond1' },
        messages: [buildMessageRecord({ sender: { firstName: 'Anna', lastName: 'Bianchi', role: 'condomino' } })],
      });
      const service = new CommunicationsMessagesService(prisma as any);
      const result = await service.list('cm1', CONDOMINO_USER);
      expect(result).toHaveLength(1);
      expect(result[0]?.senderName).toBe('Anna Bianchi');
    });

    it('throws Forbidden for condomino not in recipients', async () => {
      const prisma = createMocks({
        communication: { id: 'cm1', building: { studioId: 'st1' }, recipients: [{ condominoId: 'other' }] },
        condomino: { id: 'cond1' },
      });
      const service = new CommunicationsMessagesService(prisma as any);
      await expect(service.list('cm1', CONDOMINO_USER)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('add', () => {
    it('creates a message with trimmed body and empty attachmentIds default', async () => {
      const prisma = createMocks({
        communication: { id: 'cm1', building: { studioId: 'st1' }, recipients: [] },
        createdMessage: buildMessageRecord({ body: 'hello world' }),
      });
      const service = new CommunicationsMessagesService(prisma as any);
      const result = await service.add('cm1', ADMIN_USER, { body: '  hello world  ' });
      expect(prisma.client.communicationMessage.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ body: 'hello world', attachmentIds: [], senderId: 'u1' }),
        }),
      );
      expect(result.body).toBe('hello world');
    });

    it('throws Forbidden when body is empty after trim', async () => {
      const prisma = createMocks({
        communication: { id: 'cm1', building: { studioId: 'st1' }, recipients: [] },
      });
      const service = new CommunicationsMessagesService(prisma as any);
      await expect(service.add('cm1', ADMIN_USER, { body: '   ' })).rejects.toThrow(ForbiddenException);
    });
  });
});
