import { Prisma } from '@prisma/client';
import { BankMovementResponseDto } from '@civicozero/shared';

export const MOVEMENT_INCLUDE = {
  building: { select: { name: true } },
} as const;

export type BankMovementWithBuilding = Prisma.BankMovementGetPayload<{ include: typeof MOVEMENT_INCLUDE }>;

export function mapMovementToResponse(movement: BankMovementWithBuilding): BankMovementResponseDto {
  const dto = new BankMovementResponseDto();
  dto.id = movement.id;
  dto.date = movement.date.toISOString().slice(0, 10);
  dto.amount = Number(movement.amount);
  dto.sign = movement.sign;
  dto.description = movement.description;
  dto.counterpart = movement.counterpart ?? undefined;
  dto.iban = movement.iban ?? undefined;
  dto.buildingId = movement.buildingId;
  dto.buildingName = movement.building?.name;
  dto.reconciled = movement.reconciled;
  dto.importBatch = movement.importBatch;
  dto.fileName = movement.fileName ?? undefined;
  dto.createdAt = movement.createdAt.toISOString();
  return dto;
}
