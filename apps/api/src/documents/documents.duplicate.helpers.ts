import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UploadDocumentDto } from '@civicozero/shared';

export async function assertNoDuplicateDocument(
  prisma: PrismaService,
  dto: UploadDocumentDto,
  size: number,
): Promise<void> {
  const dup = await prisma.client.document.findFirst({
    where: { buildingId: dto.buildingId ?? null, name: dto.name, size },
    select: { id: true },
  });
  if (dup) {
    throw new ConflictException('DOCUMENT_DUPLICATE');
  }
}
