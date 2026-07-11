import { PrismaService } from '../prisma/prisma.service';

export interface AttachDocumentsArgs {
  transactionId: string;
  buildingId: string;
  documentIds: string[];
  userId: string;
}

export async function attachDocumentsToTransaction(prisma: PrismaService, args: AttachDocumentsArgs): Promise<void> {
  const { transactionId, buildingId, documentIds, userId } = args;
  const docs = await prisma.client.document.findMany({
    where: { id: { in: documentIds }, buildingId },
    select: { id: true },
  });
  const validIds = docs.map((d) => d.id);
  if (validIds.length === 0) {
    return;
  }
  await prisma.client.transactionAttachment.createMany({
    data: validIds.map((documentId) => ({ transactionId, documentId, addedById: userId })),
    skipDuplicates: true,
  });
}
