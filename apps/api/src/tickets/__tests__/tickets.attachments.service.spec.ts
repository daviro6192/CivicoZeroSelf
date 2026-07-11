import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { TicketsAttachmentsService } from '../tickets.attachments.service';

const STUDIO_ID = 'studio-1';
const BUILDING_ID = 'b1';
const CONDOMINO_ID = 'c1';

const ADMIN = { id: 'u-admin', role: 'admin', studioId: STUDIO_ID } as unknown as never;
const CONDOMINO_USER = { id: 'u-cond', role: 'condomino', studioId: null } as unknown as never;
const OTHER_CONDOMINO = { id: 'u-other', role: 'condomino', studioId: null } as unknown as never;

const ticketContext = {
  id: 't1',
  buildingId: BUILDING_ID,
  condominoId: CONDOMINO_ID,
  building: { studioId: STUDIO_ID },
};

const attachmentRecord = {
  id: 'att-1',
  ticketMessageId: 'msg-1',
  documentId: 'doc-1',
  addedAt: new Date('2026-05-20'),
  document: { name: 'foto.jpg', type: 'image/jpeg', size: 1024 },
};

function resolveCondominoRows(opts: { condomino?: { id: string; isActive: boolean } | null }) {
  if (opts.condomino === undefined) {
    return [{ id: CONDOMINO_ID, isActive: true, buildingId: BUILDING_ID }];
  }
  return opts.condomino ? [opts.condomino] : [];
}

function makeMocks(opts: { condomino?: { id: string; isActive: boolean } | null } = {}) {
  return {
    prisma: {
      client: {
        ticketMessage: {
          findUnique: jest.fn().mockResolvedValue({ ticket: ticketContext }),
        },
        ticketMessageAttachment: {
          findMany: jest.fn().mockResolvedValue([attachmentRecord]),
          findUnique: jest.fn().mockResolvedValue({
            id: 'att-1',
            ticketMessageId: 'msg-1',
            addedById: 'u-cond',
          }),
          create: jest.fn().mockResolvedValue(attachmentRecord),
          delete: jest.fn().mockResolvedValue({}),
        },
        condomino: {
          findMany: jest.fn().mockResolvedValue(resolveCondominoRows(opts)),
        },
      },
    },
    documentsService: {
      upload: jest.fn().mockResolvedValue({ id: 'doc-1', name: 'foto.jpg' }),
    },
  };
}

function build(m: ReturnType<typeof makeMocks>): TicketsAttachmentsService {
  return new TicketsAttachmentsService(m.prisma as never, m.documentsService as never);
}

describe('TicketsAttachmentsService', () => {
  describe('listForMessage', () => {
    it('returns mapped attachments for admin of the studio', async () => {
      const m = makeMocks();
      const svc = build(m);
      const list = await svc.listForMessage('msg-1', ADMIN);
      expect(list).toHaveLength(1);
      const first = list[0];
      if (!first) {
        throw new Error('expected attachment');
      }
      expect(first.name).toBe('foto.jpg');
      expect(first.documentId).toBe('doc-1');
    });

    it('rejects condomino not owner of the ticket', async () => {
      const m = makeMocks({ condomino: { id: 'other-c', isActive: true } });
      const svc = build(m);
      await expect(svc.listForMessage('msg-1', OTHER_CONDOMINO)).rejects.toThrow(NotFoundException);
    });

    it('rejects when message not found', async () => {
      const m = makeMocks();
      m.prisma.client.ticketMessage.findUnique.mockResolvedValue(null);
      const svc = build(m);
      await expect(svc.listForMessage('missing', ADMIN)).rejects.toThrow(NotFoundException);
    });
  });

  describe('uploadToMessage', () => {
    const file = { buffer: Buffer.from('x'), originalname: 'foto.jpg', size: 1, mimetype: 'image/jpeg' };
    const dto = { name: 'foto' };

    it('uploads document and creates attachment for ticket owner condomino', async () => {
      const m = makeMocks();
      const svc = build(m);
      await svc.uploadToMessage('msg-1', CONDOMINO_USER, dto, file);
      expect(m.documentsService.upload).toHaveBeenCalledWith(
        STUDIO_ID,
        'u-cond',
        expect.objectContaining({ category: 'ticket', buildingId: BUILDING_ID }),
        file,
      );
      expect(m.prisma.client.ticketMessageAttachment.create).toHaveBeenCalledWith({
        data: { ticketMessageId: 'msg-1', documentId: 'doc-1', addedById: 'u-cond' },
        include: expect.any(Object),
      });
    });

    it('rejects without file', async () => {
      const m = makeMocks();
      const svc = build(m);
      await expect(svc.uploadToMessage('msg-1', ADMIN, dto, undefined)).rejects.toThrow(BadRequestException);
    });

    it('always uploads with category ticket and buildingId from ticket', async () => {
      const m = makeMocks();
      const svc = build(m);
      await svc.uploadToMessage('msg-1', ADMIN, dto, file);
      const args = m.documentsService.upload.mock.calls[0]?.[2] as { category: string; buildingId: string };
      expect(args.category).toBe('ticket');
      expect(args.buildingId).toBe(BUILDING_ID);
    });
  });

  describe('remove', () => {
    it('allows admin to remove any attachment', async () => {
      const m = makeMocks();
      const svc = build(m);
      await svc.remove('msg-1', 'att-1', ADMIN);
      expect(m.prisma.client.ticketMessageAttachment.delete).toHaveBeenCalled();
    });

    it('allows condomino to remove own attachment', async () => {
      const m = makeMocks();
      const svc = build(m);
      await svc.remove('msg-1', 'att-1', CONDOMINO_USER);
      expect(m.prisma.client.ticketMessageAttachment.delete).toHaveBeenCalled();
    });

    it('rejects condomino removing attachment added by someone else', async () => {
      const m = makeMocks();
      m.prisma.client.ticketMessageAttachment.findUnique.mockResolvedValue({
        id: 'att-1',
        ticketMessageId: 'msg-1',
        addedById: 'u-admin',
      });
      const svc = build(m);
      await expect(svc.remove('msg-1', 'att-1', CONDOMINO_USER)).rejects.toThrow(ForbiddenException);
    });

    it('rejects when attachment belongs to a different message', async () => {
      const m = makeMocks();
      m.prisma.client.ticketMessageAttachment.findUnique.mockResolvedValue({
        id: 'att-1',
        ticketMessageId: 'other-msg',
        addedById: 'u-cond',
      });
      const svc = build(m);
      await expect(svc.remove('msg-1', 'att-1', ADMIN)).rejects.toThrow(NotFoundException);
    });
  });
});
