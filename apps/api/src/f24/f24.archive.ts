import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../documents/storage/storage.service';
import { encryptBuffer } from '../documents/file-crypto';
import { F24PdfService } from './f24.pdf.service';
import { buildF24Tracciato } from './f24.tracciato';
import { F24_INCLUDE, F24WithRelations } from './f24.mappers';

export interface F24ArchiveContext {
  prisma: PrismaService;
  storage: StorageService;
  pdf: F24PdfService;
}

export interface F24BuildingContext {
  id: string;
  name: string;
  address: string;
  city: string;
  cap: string;
  cf: string | null;
  studioId: string;
  studio: { name: string };
}

// Renders the F24 pdf, archives it in the documents storage and stores the
// telematic tracciato on the record.
export async function finalizeF24(
  ctx: F24ArchiveContext,
  f24Id: string,
  building: F24BuildingContext,
  uploaderId: string,
): Promise<F24WithRelations> {
  const f24 = await ctx.prisma.client.f24Model.findUniqueOrThrow({ where: { id: f24Id }, include: F24_INCLUDE });
  const lines = f24.lines.map((line) => ({
    codiceTributo: line.codiceTributo,
    referenceMonth: line.referenceMonth,
    referenceYear: line.referenceYear,
    amount: Number(line.amount),
  }));
  const dueDate = f24.dueDate.toISOString().slice(0, 10);
  const buffer = await ctx.pdf.generateBuffer(
    { name: building.name, address: building.address, city: building.city, cap: building.cap, cf: building.cf },
    { dueDate, totalAmount: Number(f24.totalAmount), lines },
    building.studio.name,
  );
  const documentId = randomUUID();
  const s3Key = `${building.studioId}/${documentId}`;
  const encrypted = encryptBuffer(buffer, `${documentId}:${building.studioId}`);
  await ctx.storage.put(s3Key, encrypted, 'application/octet-stream');
  try {
    await ctx.prisma.client.document.create({
      data: {
        id: documentId,
        name: `F24 ${building.name} scadenza ${dueDate}.pdf`,
        category: 'altro',
        type: 'application/pdf',
        size: buffer.length,
        s3Key,
        notes: null,
        tags: [],
        buildingId: building.id,
        uploadedById: uploaderId,
        condominoId: null,
      },
    });
    const tracciato = buildF24Tracciato({
      buildingName: building.name,
      buildingCf: building.cf ?? '',
      dueDate: f24.dueDate,
      totalAmount: Number(f24.totalAmount),
      lines,
    });
    return await ctx.prisma.client.f24Model.update({
      where: { id: f24Id },
      data: { pdfDocumentId: documentId, tracciato },
      include: F24_INCLUDE,
    });
  } catch (err) {
    await ctx.storage.delete(s3Key).catch(() => undefined);
    throw err;
  }
}
