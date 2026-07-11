import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../documents/storage/storage.service';
import { encryptBuffer } from '../documents/file-crypto';

interface ArchiveParams {
  prisma: PrismaService;
  storage: StorageService;
  assemblyId: string;
  buildingId: string;
  studioId: string;
  uploaderId: string;
  buffer: Buffer;
  name: string;
  category: 'verbale' | 'altro';
  kind: 'pre' | 'post';
}

export async function archiveAssemblyPdf(p: ArchiveParams): Promise<string> {
  const documentId = randomUUID();
  const s3Key = `${p.studioId}/${documentId}`;
  const aad = `${documentId}:${p.studioId}`;
  const encrypted = encryptBuffer(p.buffer, aad);
  await p.storage.put(s3Key, encrypted, 'application/octet-stream');
  try {
    await p.prisma.client.document.create({
      data: {
        id: documentId,
        name: p.name,
        category: p.category,
        type: 'application/pdf',
        size: p.buffer.length,
        s3Key,
        notes: null,
        tags: [],
        buildingId: p.buildingId,
        uploadedById: p.uploaderId,
        condominoId: null,
      },
    });
    await p.prisma.client.assemblyAttachment.create({
      data: {
        assemblyId: p.assemblyId,
        documentId,
        kind: p.kind,
        order: 0,
        addedById: p.uploaderId,
      },
    });
    return documentId;
  } catch (err) {
    await p.storage.delete(s3Key).catch(() => undefined);
    throw err;
  }
}
