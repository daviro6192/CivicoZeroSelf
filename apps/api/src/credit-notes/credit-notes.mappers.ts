import { Prisma } from '@prisma/client';
import { CreditNoteResponseDto } from '@civicozero/shared';

export type CreditNoteWithRelations = Prisma.CreditNoteGetPayload<{
  include: {
    unit: { select: { number: true } };
  };
}>;

export type CreditNoteWithStudio = CreditNoteWithRelations & {
  building: { studioId: string };
};

export function mapToResponse(note: CreditNoteWithRelations): CreditNoteResponseDto {
  const dto = new CreditNoteResponseDto();
  dto.id = note.id;
  dto.amount = Number(note.amount);
  dto.description = note.description;
  dto.unitId = note.unitId ?? undefined;
  dto.unitNumber = note.unit?.number ?? undefined;
  dto.type = note.type;
  dto.rateId = note.rateId ?? undefined;
  dto.transactionId = note.transactionId ?? undefined;
  dto.buildingId = note.buildingId;
  dto.voidedAt = note.voidedAt ? note.voidedAt.toISOString() : undefined;
  dto.createdAt = note.createdAt.toISOString();
  return dto;
}
