import { Prisma } from '@prisma/client';
import { TransactionResponseDto } from '@civicozero/shared';

export type TransactionWithRelations = Prisma.TransactionGetPayload<{
  include: {
    building: { select: { id: true; name: true; studioId: true } };
    supplier: { select: { id: true; company: true } };
    attachments: { select: { documentId: true } };
  };
}>;

function toOptionalNumber(value: unknown): number | undefined {
  return value ? Number(value) : undefined;
}

function toOptionalString(value: string | null | undefined): string | undefined {
  return value ?? undefined;
}

export function mapToResponse(t: TransactionWithRelations): TransactionResponseDto {
  const dto = new TransactionResponseDto();
  dto.id = t.id;
  dto.date = t.date.toISOString().split('T')[0] ?? '';
  dto.description = t.description;
  dto.amount = Number(t.amount);
  dto.type = t.type;
  dto.category = t.category;
  dto.source = t.source;
  dto.buildingId = t.buildingId;
  dto.buildingName = t.building.name;
  dto.supplierId = toOptionalString(t.supplierId);
  dto.supplierName = t.supplier?.company ?? undefined;
  dto.condominoId = toOptionalString(t.condominoId);
  dto.maintenanceId = toOptionalString(t.maintenanceId);
  dto.rateId = toOptionalString(t.rateId);
  dto.netAmount = toOptionalNumber(t.netAmount);
  dto.vatRate = toOptionalNumber(t.vatRate);
  dto.vatAmount = toOptionalNumber(t.vatAmount);
  dto.paymentDueDate = t.paymentDueDate ? (t.paymentDueDate.toISOString().split('T')[0] ?? undefined) : undefined;
  dto.paidAt = t.paidAt ? t.paidAt.toISOString() : undefined;
  dto.fiscalYear = t.fiscalYear ?? undefined;
  dto.attachmentIds = t.attachments.map((a) => a.documentId);
  dto.createdAt = t.createdAt.toISOString();
  return dto;
}
