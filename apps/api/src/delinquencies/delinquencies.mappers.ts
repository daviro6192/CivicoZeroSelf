import { DelinquencyResponseDto } from '@civicozero/shared';
import { Prisma } from '@prisma/client';

export type DelinquencyRecord = Prisma.DelinquencyGetPayload<{
  include: {
    condomino: {
      include: {
        user: { select: { firstName: true; lastName: true; email: true } };
      };
    };
    building: { select: { id: true; name: true; studioId: true } };
  };
}>;

export function mapToResponse(record: DelinquencyRecord): DelinquencyResponseDto {
  const dto = new DelinquencyResponseDto();
  dto.id = record.id;
  dto.condominoId = record.condominoId;
  dto.condominoName = `${record.condomino.user.firstName} ${record.condomino.user.lastName}`.trim();
  dto.buildingId = record.buildingId;
  dto.buildingName = record.building.name;
  dto.totalOwed = Number(record.totalOwed);
  dto.monthsOverdue = record.monthsOverdue;
  dto.status = record.status;
  dto.lastPaymentDate = record.lastPaymentDate?.toISOString() ?? undefined;
  dto.notificationsSent = record.notificationsSent;
  dto.lastNotificationDate = record.lastNotificationDate?.toISOString() ?? undefined;
  dto.unpaidRatesCount = record.unpaidRatesCount;
  dto.createdAt = record.createdAt.toISOString();
  return dto;
}
