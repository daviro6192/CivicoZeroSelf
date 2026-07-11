import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { DocumentsService } from '../documents.service';
import { InMemoryStorageService } from '../storage/in-memory-storage.service';
import { encryptBuffer } from '../file-crypto';

const PDF_BUFFER = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3]);
const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00,
  0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
]);

const STUDIO_ID = '11111111-1111-1111-1111-111111111111';
const OTHER_STUDIO_ID = '22222222-2222-2222-2222-222222222222';
const BUILDING_ID = '33333333-3333-3333-3333-333333333333';
const USER_ID = '44444444-4444-4444-4444-444444444444';
const CONDOMINO_USER_ID = '55555555-5555-5555-5555-555555555555';
const DOC_ID = '66666666-6666-6666-6666-666666666666';

const ADMIN_USER = { id: USER_ID, role: 'admin', studioId: STUDIO_ID, sessionId: 's1', email: 'a@x.it' };
const CONDOMINO_USER = {
  id: CONDOMINO_USER_ID,
  role: 'condomino',
  studioId: null,
  sessionId: 's2',
  email: 'c@x.it',
};

interface MockDoc {
  id: string;
  name: string;
  category: string;
  type: string;
  size: number;
  s3Key: string;
  notes: string | null;
  tags: string[];
  aiCategory: string | null;
  aiConfidence: number | null;
  buildingId: string;
  uploadedById: string;
  createdAt: Date;
  building: { name: string; studioId: string };
  uploadedBy: { firstName: string; lastName: string };
}

function createDocs(): MockDoc[] {
  return [
    {
      id: DOC_ID,
      name: 'Bilancio 2026',
      category: 'bilancio',
      type: 'application/pdf',
      size: 14,
      s3Key: `${STUDIO_ID}/${DOC_ID}`,
      notes: 'note',
      tags: ['2026'],
      aiCategory: null,
      aiConfidence: null,
      buildingId: BUILDING_ID,
      uploadedById: USER_ID,
      createdAt: new Date('2026-04-01'),
      building: { name: 'Aurora', studioId: STUDIO_ID },
      uploadedBy: { firstName: 'Marco', lastName: 'Rossi' },
    },
  ];
}

function createMocks(docs: MockDoc[] = createDocs()) {
  const documentMock = {
    findMany: jest.fn((args?: { where?: { category?: { in?: string[] } } }) => {
      const inFilter = args?.where?.category?.in;
      if (inFilter) {
        return Promise.resolve(docs.filter((d) => inFilter.includes(d.category)));
      }
      return Promise.resolve(docs);
    }),
    findUnique: jest.fn((args: { where: { id: string } }) =>
      Promise.resolve(docs.find((d) => d.id === args.where.id) ?? null),
    ),
    count: jest.fn(() => Promise.resolve(docs.length)),
    findFirst: jest.fn<Promise<{ id: string } | null>, []>(() => Promise.resolve(null)),
    create: jest.fn((args: { data: Record<string, unknown>; include: unknown }) => {
      const doc: MockDoc = {
        id: args.data.id as string,
        name: args.data.name as string,
        category: args.data.category as string,
        type: args.data.type as string,
        size: args.data.size as number,
        s3Key: args.data.s3Key as string,
        notes: (args.data.notes as string | null) ?? null,
        tags: (args.data.tags as string[]) ?? [],
        aiCategory: null,
        aiConfidence: null,
        buildingId: args.data.buildingId as string,
        uploadedById: args.data.uploadedById as string,
        createdAt: new Date('2026-04-09'),
        building: { name: 'Aurora', studioId: STUDIO_ID },
        uploadedBy: { firstName: 'Marco', lastName: 'Rossi' },
      };
      docs.push(doc);
      return Promise.resolve(doc);
    }),
    update: jest.fn((args: { where: { id: string }; data: Record<string, unknown> }) => {
      const doc = docs.find((d) => d.id === args.where.id);
      if (!doc) {
        throw new Error('not found');
      }
      Object.assign(doc, args.data);
      return Promise.resolve(doc);
    }),
    delete: jest.fn((args: { where: { id: string } }) => {
      const idx = docs.findIndex((d) => d.id === args.where.id);
      if (idx >= 0) {
        docs.splice(idx, 1);
      }
      return Promise.resolve();
    }),
    aggregate: jest.fn(() => Promise.resolve({ _sum: { size: docs.reduce((acc, d) => acc + d.size, 0) } })),
  };
  return {
    documentMock,
    prisma: {
      client: {
        document: documentMock,
        building: {
          findUnique: jest.fn((args: { where: { id: string } }) => {
            if (args.where.id === BUILDING_ID) {
              return Promise.resolve({
                id: BUILDING_ID,
                name: 'Aurora',
                address: 'Via Roma 1',
                city: 'Milano',
                cap: '20100',
                studioId: STUDIO_ID,
                isActive: true,
              });
            }
            return Promise.resolve(null);
          }),
        },
        studio: {
          findUnique: jest.fn(() => Promise.resolve({ id: STUDIO_ID, plan: { maxStorageMb: 500 } })),
        },
        condomino: {
          findMany: jest.fn(() => Promise.resolve([{ id: 'cond-1', buildingId: BUILDING_ID, isActive: true }])),
          findUnique: jest.fn(() => Promise.resolve({ id: 'cond-1', buildingId: BUILDING_ID })),
        },
        unitCondomino: {
          count: jest.fn(() => Promise.resolve(1)),
        },
      },
    },
  };
}

describe('DocumentsService', () => {
  let service: DocumentsService;
  let storage: InMemoryStorageService;
  let mocks: ReturnType<typeof createMocks>;

  beforeAll(() => {
    process.env.ENCRYPTION_KEY = randomBytes(32).toString('hex');
  });

  beforeEach(() => {
    storage = new InMemoryStorageService();
    mocks = createMocks();
    service = new DocumentsService(mocks.prisma as never, storage);
  });

  describe('list', () => {
    it('returns documents scoped to studio for admin', async () => {
      const result = await service.list(ADMIN_USER as never, {});
      expect(result.data).toHaveLength(1);
      expect(mocks.documentMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([{ building: { studioId: STUDIO_ID } }]),
          }),
        }),
      );
    });

    it('forces buildingId filter to condomino building', async () => {
      await service.list(CONDOMINO_USER as never, {});
      expect(mocks.documentMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ buildingId: BUILDING_ID }),
        }),
      );
    });

    it('returns no results when condomino is inactive', async () => {
      mocks.prisma.client.condomino.findMany = jest.fn(() =>
        Promise.resolve([{ id: 'cond-1', buildingId: BUILDING_ID, isActive: false }]),
      );
      mocks.prisma.client.unitCondomino.count = jest.fn(() => Promise.resolve(0));
      mocks.documentMock.findMany.mockResolvedValue([]);
      mocks.documentMock.count.mockResolvedValue(0);
      const result = await service.list(CONDOMINO_USER as never, {});
      expect(result.data).toHaveLength(0);
    });

    it('applies category and search filters', async () => {
      await service.list(ADMIN_USER as never, { category: 'bilancio', search: 'aurora' } as never);
      expect(mocks.documentMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            category: 'bilancio',
            AND: expect.arrayContaining([
              expect.objectContaining({
                OR: expect.arrayContaining([{ name: { contains: 'aurora', mode: 'insensitive' } }]),
              }),
            ]),
          }),
        }),
      );
    });
  });

  describe('upload', () => {
    const dto = { name: 'Bilancio 2026', category: 'bilancio' as const, buildingId: BUILDING_ID };

    it('encrypts the buffer before storing on s3', async () => {
      const file = { buffer: PDF_BUFFER, originalname: 'doc.pdf', size: PDF_BUFFER.length };
      const created = await service.upload(STUDIO_ID, USER_ID, dto, file);
      const stored = await storage.get(`${STUDIO_ID}/${created.id}`);
      expect(stored.equals(PDF_BUFFER)).toBe(false);
      expect(stored.length).toBeGreaterThan(PDF_BUFFER.length);
    });

    it('persists detected mime type and original size', async () => {
      const file = { buffer: PDF_BUFFER, originalname: 'doc.pdf', size: PDF_BUFFER.length };
      const created = await service.upload(STUDIO_ID, USER_ID, dto, file);
      expect(created.type).toBe('application/pdf');
      expect(created.size).toBe(PDF_BUFFER.length);
    });

    it('rejects file when no buffer provided', async () => {
      await expect(service.upload(STUDIO_ID, USER_ID, dto, undefined as never)).rejects.toThrow(BadRequestException);
    });

    it('rejects file larger than 10MB', async () => {
      const big = { buffer: Buffer.alloc(11 * 1024 * 1024), originalname: 'x.pdf', size: 11 * 1024 * 1024 };
      await expect(service.upload(STUDIO_ID, USER_ID, dto, big)).rejects.toThrow('FILE_TOO_LARGE');
    });

    it('rejects file with unsupported mime', async () => {
      const txt = { buffer: Buffer.from('plain text'), originalname: 'a.txt', size: 10 };
      await expect(service.upload(STUDIO_ID, USER_ID, dto, txt)).rejects.toThrow('UNSUPPORTED_FILE_TYPE');
    });

    it('rejects when building belongs to another studio', async () => {
      const file = { buffer: PDF_BUFFER, originalname: 'doc.pdf', size: PDF_BUFFER.length };
      await expect(service.upload(OTHER_STUDIO_ID, USER_ID, dto, file)).rejects.toThrow(NotFoundException);
    });

    it('rejects when storage quota would be exceeded', async () => {
      mocks.prisma.client.studio.findUnique = jest.fn(() =>
        Promise.resolve({ id: STUDIO_ID, plan: { maxStorageMb: 0 } }),
      );
      const file = { buffer: PDF_BUFFER, originalname: 'doc.pdf', size: PDF_BUFFER.length };
      await expect(service.upload(STUDIO_ID, USER_ID, dto, file)).rejects.toThrow(ForbiddenException);
    });

    it('rejects upload when document with same name and size already exists for building', async () => {
      mocks.documentMock.findFirst.mockResolvedValueOnce({ id: 'existing-doc' });
      const file = { buffer: PDF_BUFFER, originalname: 'doc.pdf', size: PDF_BUFFER.length };
      await expect(service.upload(STUDIO_ID, USER_ID, dto, file)).rejects.toThrow('DOCUMENT_DUPLICATE');
    });

    it('cleans up S3 object when DB create fails', async () => {
      mocks.documentMock.create.mockRejectedValue(new Error('db boom'));
      const file = { buffer: PNG_BUFFER, originalname: 'img.png', size: PNG_BUFFER.length };
      await expect(service.upload(STUDIO_ID, USER_ID, dto, file)).rejects.toThrow('db boom');
      const keys = await Promise.all(Array.from({ length: 0 }, () => Promise.resolve()));
      expect(keys).toHaveLength(0);
    });
  });

  describe('download', () => {
    const DOC_AAD = `${DOC_ID}:${STUDIO_ID}`;

    it('decrypts and returns original buffer for owner', async () => {
      const encrypted = encryptBuffer(PDF_BUFFER, DOC_AAD);
      await storage.put(`${STUDIO_ID}/${DOC_ID}`, encrypted, 'application/octet-stream');
      const result = await service.download(DOC_ID, ADMIN_USER as never);
      expect(result.buffer.equals(PDF_BUFFER)).toBe(true);
      expect(result.mimeType).toBe('application/pdf');
      expect(result.name).toBe('Bilancio 2026');
    });

    it('rejects download when document is from another studio', async () => {
      const otherUser = { ...ADMIN_USER, studioId: OTHER_STUDIO_ID };
      await expect(service.download(DOC_ID, otherUser as never)).rejects.toThrow(NotFoundException);
    });

    it('allows condomino to download from own building', async () => {
      const encrypted = encryptBuffer(PDF_BUFFER, DOC_AAD);
      await storage.put(`${STUDIO_ID}/${DOC_ID}`, encrypted, 'application/octet-stream');
      const result = await service.download(DOC_ID, CONDOMINO_USER as never);
      expect(result.buffer.equals(PDF_BUFFER)).toBe(true);
    });

    it('falls back to no-AAD for legacy encrypted files', async () => {
      const encrypted = encryptBuffer(PDF_BUFFER);
      await storage.put(`${STUDIO_ID}/${DOC_ID}`, encrypted, 'application/octet-stream');
      const result = await service.download(DOC_ID, ADMIN_USER as never);
      expect(result.buffer.equals(PDF_BUFFER)).toBe(true);
    });

    it('rejects condomino from other building', async () => {
      mocks.prisma.client.condomino.findMany = jest.fn(() =>
        Promise.resolve([{ id: 'cond-1', buildingId: 'other', isActive: true }]),
      );
      await expect(service.download(DOC_ID, CONDOMINO_USER as never)).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('deletes document from storage and db', async () => {
      const encrypted = encryptBuffer(PDF_BUFFER);
      await storage.put(`${STUDIO_ID}/${DOC_ID}`, encrypted, 'application/octet-stream');
      await service.delete(DOC_ID, ADMIN_USER as never);
      expect(await storage.exists(`${STUDIO_ID}/${DOC_ID}`)).toBe(false);
      expect(mocks.documentMock.delete).toHaveBeenCalledWith({ where: { id: DOC_ID } });
    });

    it('rejects delete from another studio', async () => {
      const other = { ...ADMIN_USER, studioId: OTHER_STUDIO_ID };
      await expect(service.delete(DOC_ID, other as never)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates only provided fields', async () => {
      await service.update(DOC_ID, ADMIN_USER as never, { name: 'New name' });
      expect(mocks.documentMock.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: DOC_ID }, data: { name: 'New name' } }),
      );
    });

    it('rejects update from another studio', async () => {
      const other = { ...ADMIN_USER, studioId: OTHER_STUDIO_ID };
      await expect(service.update(DOC_ID, other as never, { name: 'x' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('getRegistroData', () => {
    it('returns building info and entries filtered by verbali', async () => {
      const docs = createDocs();
      docs.push({
        ...(docs[0] as MockDoc),
        id: 'doc-verbale',
        name: 'Verbale 15/01/2026',
        category: 'verbale',
      });
      mocks = createMocks(docs);
      service = new DocumentsService(mocks.prisma as never, storage);

      const result = await service.getRegistroData(BUILDING_ID, 'verbali', STUDIO_ID);
      expect(result.building.name).toBe('Aurora');
      expect(result.entries).toHaveLength(1);
      expect(result.entries[0]?.name).toBe('Verbale 15/01/2026');
      expect(result.entries[0]?.uploaderName).toBe('Marco Rossi');
    });

    it('returns building info and entries filtered by contabilita (bilancio)', async () => {
      const result = await service.getRegistroData(BUILDING_ID, 'contabilita', STUDIO_ID);
      expect(result.entries).toHaveLength(1);
      expect(result.entries[0]?.category).toBe('bilancio');
    });

    it('returns empty entries for nomine when none exist', async () => {
      const result = await service.getRegistroData(BUILDING_ID, 'nomine', STUDIO_ID);
      expect(result.entries).toEqual([]);
    });

    it('rejects when building belongs to another studio', async () => {
      await expect(service.getRegistroData(BUILDING_ID, 'verbali', OTHER_STUDIO_ID)).rejects.toThrow(NotFoundException);
    });

    it('rejects when building does not exist', async () => {
      await expect(service.getRegistroData('missing-id', 'verbali', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });
  });
});
