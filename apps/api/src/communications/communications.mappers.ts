import { CommunicationResponseDto, CommunicationRecipientDto } from '@civicozero/shared';

export interface CommunicationRecord {
  id: string;
  subject: string;
  body: string;
  status: string;
  buildingId: string;
  sentDate: Date | null;
  attachmentIds: string[];
  createdAt: Date;
  updatedAt: Date;
  building?: { name: string; studioId: string } | null;
  recipients?: {
    id: string;
    condominoId: string;
    status: string;
    condomino: {
      user: { id: string; firstName: string; lastName: string; email: string };
    };
  }[];
}

export const COMMUNICATION_INCLUDE = {
  building: { select: { name: true, studioId: true } },
  recipients: {
    include: {
      condomino: {
        include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
      },
    },
  },
} as const;

function mapRecipient(r: NonNullable<CommunicationRecord['recipients']>[number]): CommunicationRecipientDto {
  const dto = new CommunicationRecipientDto();
  dto.condominoId = r.condominoId;
  dto.condominoName = `${r.condomino.user.firstName} ${r.condomino.user.lastName}`;
  dto.status = r.status as CommunicationRecipientDto['status'];
  return dto;
}

export function mapToResponse(c: CommunicationRecord): CommunicationResponseDto {
  const dto = new CommunicationResponseDto();
  dto.id = c.id;
  dto.subject = c.subject;
  dto.body = c.body;
  dto.status = c.status as CommunicationResponseDto['status'];
  dto.buildingId = c.buildingId;
  dto.buildingName = c.building?.name ?? '';
  dto.recipientCount = c.recipients?.length ?? 0;
  dto.attachmentIds = c.attachmentIds;
  if (c.recipients) {
    dto.recipients = c.recipients.map(mapRecipient);
  }
  if (c.sentDate) {
    dto.sentDate = c.sentDate.toISOString();
  }
  dto.createdAt = c.createdAt.toISOString();
  return dto;
}
