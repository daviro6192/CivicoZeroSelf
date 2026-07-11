import { ConflictException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import type { BalanceSheetResponseDto, CreateBalanceSheetFromDocumentDto } from '@civicozero/shared';
import { mapToResponse } from './balance-sheets.mappers';

const INCLUDE_LINES = {
  lines: { include: { supplier: { select: { id: true, company: true } } } },
} as const;

interface DocAvailabilityArgs {
  prisma: PrismaService;
  documentId: string;
  buildingId: string;
  studioId: string;
}

export async function assertDocumentAvailableForBalanceSheet({
  prisma,
  documentId,
  buildingId,
  studioId,
}: DocAvailabilityArgs): Promise<void> {
  const doc = await prisma.client.document.findUnique({
    where: { id: documentId },
    include: {
      building: { select: { studioId: true } },
      balanceSheetSource: { select: { id: true } },
    },
  });
  if (!doc || !doc.building || doc.building.studioId !== studioId || doc.buildingId !== buildingId) {
    throw new NotFoundException('DOCUMENT_NOT_FOUND');
  }
  if (doc.balanceSheetSource) {
    throw new ConflictException('DOCUMENT_ALREADY_LINKED');
  }
}

interface CreateFromDocArgs {
  prisma: PrismaService;
  studioId: string;
  userId: string;
  dto: CreateBalanceSheetFromDocumentDto;
}

export async function createBalanceSheetFromDocument({
  prisma,
  userId,
  dto,
}: CreateFromDocArgs): Promise<BalanceSheetResponseDto> {
  const total = dto.lines.reduce((s, l) => s + l.amount, 0);
  const bs = await prisma.client.balanceSheet.create({
    data: {
      buildingId: dto.buildingId,
      year: dto.year,
      type: dto.type,
      total,
      uploadedBy: userId,
      sourceDocumentId: dto.documentId,
      lines: {
        create: dto.lines.map((l) => ({
          category: l.category,
          amount: l.amount,
          notes: l.notes,
        })),
      },
    },
    include: INCLUDE_LINES,
  });
  return mapToResponse(bs);
}
