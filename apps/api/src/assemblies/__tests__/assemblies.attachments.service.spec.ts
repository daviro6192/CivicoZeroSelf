import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AssembliesAttachmentsService } from '../assemblies.attachments.service';
import { AuthenticatedUser } from '../../auth/types';

const ADMIN: AuthenticatedUser = { id: 'u1', role: 'admin', studioId: 'st1' } as AuthenticatedUser;

function createMocks(overrides: { document?: unknown; existingAttachment?: unknown } = {}) {
  const assembly = {
    id: 'a1',
    buildingId: 'b1',
    status: 'bozza',
    building: { studioId: 'st1' },
  };
  const document = 'document' in overrides ? overrides.document : { id: 'd1', buildingId: 'b1' };
  const existingAttachment = 'existingAttachment' in overrides ? overrides.existingAttachment : null;
  return {
    prisma: {
      client: {
        assembly: { findUnique: jest.fn(() => Promise.resolve(assembly)) },
        document: { findUnique: jest.fn(() => Promise.resolve(document)) },
        assemblyAttachment: {
          findMany: jest.fn(() => Promise.resolve([])),
          findUnique: jest.fn(() => Promise.resolve(existingAttachment)),
          create: jest.fn(() =>
            Promise.resolve({
              id: 'att1',
              assemblyId: 'a1',
              documentId: 'd1',
              kind: 'altro',
              order: 0,
              addedAt: new Date('2026-04-28T10:00:00Z'),
              document: { name: 'doc.pdf', type: 'application/pdf', size: 1024 },
              addedBy: { firstName: 'Mario', lastName: 'Rossi' },
            }),
          ),
          update: jest.fn(() =>
            Promise.resolve({
              id: 'att1',
              assemblyId: 'a1',
              documentId: 'd1',
              kind: 'verbale_firmato',
              order: 1,
              addedAt: new Date('2026-04-28T10:00:00Z'),
              document: { name: 'doc.pdf', type: 'application/pdf', size: 1024 },
              addedBy: { firstName: 'Mario', lastName: 'Rossi' },
            }),
          ),
          delete: jest.fn(() => Promise.resolve()),
        },
      },
    },
    documentsService: { upload: jest.fn(() => Promise.resolve({ id: 'd-new', name: 'new.pdf' })) },
  };
}

function makeService(m: ReturnType<typeof createMocks>): AssembliesAttachmentsService {
  return new AssembliesAttachmentsService(m.prisma as never, m.documentsService as never);
}

describe('AssembliesAttachmentsService', () => {
  describe('attachExisting', () => {
    it('attaches a document from the same building', async () => {
      const m = createMocks();
      const svc = makeService(m);
      const result = await svc.attachExisting('a1', ADMIN, { documentId: 'd1' });
      expect(result.documentId).toBe('d1');
      expect(m.prisma.client.assemblyAttachment.create).toHaveBeenCalled();
    });

    it('rejects when document belongs to a different building', async () => {
      const m = createMocks({ document: { id: 'd1', buildingId: 'b-other' } });
      const svc = makeService(m);
      await expect(svc.attachExisting('a1', ADMIN, { documentId: 'd1' })).rejects.toThrow(BadRequestException);
    });

    it('rejects when document does not exist', async () => {
      const m = createMocks({ document: null });
      const svc = makeService(m);
      await expect(svc.attachExisting('a1', ADMIN, { documentId: 'd1' })).rejects.toThrow(NotFoundException);
    });

    it('rejects when already attached', async () => {
      const m = createMocks({ existingAttachment: { id: 'att-existing' } });
      const svc = makeService(m);
      await expect(svc.attachExisting('a1', ADMIN, { documentId: 'd1' })).rejects.toThrow(BadRequestException);
    });
  });

  describe('upload', () => {
    it('uploads a new document via DocumentsService and attaches it', async () => {
      const m = createMocks();
      const svc = makeService(m);
      const file = { buffer: Buffer.from('x'), originalname: 'x.pdf', size: 1, mimetype: 'application/pdf' };
      await svc.upload('a1', ADMIN, { documentId: '', name: 'new.pdf', category: 'altro' } as never, file);
      expect(m.documentsService.upload).toHaveBeenCalledWith(
        'st1',
        'u1',
        expect.objectContaining({ buildingId: 'b1', name: 'new.pdf' }),
        file,
      );
    });
  });

  describe('list', () => {
    it('returns attachments mapped to dto', async () => {
      const m = createMocks();
      (m.prisma.client.assemblyAttachment.findMany as jest.Mock).mockResolvedValueOnce([
        {
          id: 'att1',
          assemblyId: 'a1',
          documentId: 'd1',
          kind: 'pre',
          order: 0,
          addedAt: new Date('2026-04-28T10:00:00Z'),
          document: { name: 'doc.pdf', type: 'application/pdf', size: 1024 },
          addedBy: { firstName: 'Mario', lastName: 'Rossi' },
        },
      ]);
      const svc = makeService(m);
      const result = await svc.list('a1', ADMIN, {});
      expect(result).toHaveLength(1);
      const first = result[0];
      if (!first) {
        throw new Error('expected first attachment');
      }
      expect(first.kind).toBe('pre');
      expect(first.addedByName).toBe('Mario Rossi');
    });
  });

  describe('update', () => {
    it('updates kind and order of an attachment', async () => {
      const m = createMocks();
      const svc = makeService(m);
      const result = await svc.update('a1', 'att1', ADMIN, { kind: 'verbale_firmato', order: 1 });
      expect(result.kind).toBe('verbale_firmato');
      expect(result.order).toBe(1);
    });
  });

  describe('remove', () => {
    it('deletes the attachment record', async () => {
      const m = createMocks();
      const svc = makeService(m);
      await svc.remove('a1', 'att1', ADMIN);
      expect(m.prisma.client.assemblyAttachment.delete).toHaveBeenCalledWith({ where: { id: 'att1' } });
    });
  });
});
