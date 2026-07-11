import { Prisma } from '@prisma/client';
import { BalanceSheetResponseDto, BalanceSheetLineDto } from '@civicozero/shared';

export type BalanceSheetWithLines = Prisma.BalanceSheetGetPayload<{
  include: { lines: { include: { supplier: { select: { id: true; company: true } } } } };
}>;

export type BalanceSheetWithStudio = BalanceSheetWithLines & {
  building: { studioId: string };
};

export function mapToResponse(bs: BalanceSheetWithLines): BalanceSheetResponseDto {
  const dto = new BalanceSheetResponseDto();
  dto.id = bs.id;
  dto.buildingId = bs.buildingId;
  dto.year = bs.year;
  dto.type = bs.type;
  dto.total = Number(bs.total);
  dto.uploadedBy = bs.uploadedBy;
  dto.aiSummary = bs.aiSummary ?? undefined;
  dto.aiSummaryGeneratedAt = bs.aiSummaryGeneratedAt?.toISOString();
  dto.lockedAt = bs.lockedAt?.toISOString();
  dto.lockedById = bs.lockedById ?? undefined;
  dto.lockedReason = bs.lockedReason ?? undefined;
  dto.lines = bs.lines.map((l) => {
    const line = new BalanceSheetLineDto();
    line.id = l.id;
    line.category = l.category;
    line.amount = Number(l.amount);
    line.notes = l.notes ?? undefined;
    line.supplierId = l.supplierId ?? undefined;
    line.supplierName = l.supplier?.company;
    return line;
  });
  dto.createdAt = bs.createdAt.toISOString();
  return dto;
}
