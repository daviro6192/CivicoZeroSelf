import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CommunicationMessageDto, CreateCommunicationMessageDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';

interface MessageRecord {
  id: string;
  communicationId: string;
  senderId: string;
  body: string;
  attachmentIds: string[];
  createdAt: Date;
  sender: { firstName: string; lastName: string; role: string };
}

function mapMessage(m: MessageRecord): CommunicationMessageDto {
  const dto = new CommunicationMessageDto();
  dto.id = m.id;
  dto.communicationId = m.communicationId;
  dto.senderId = m.senderId;
  dto.senderName = `${m.sender.firstName} ${m.sender.lastName}`.trim();
  dto.senderRole = m.sender.role;
  dto.body = m.body;
  dto.attachmentIds = m.attachmentIds.length > 0 ? m.attachmentIds : undefined;
  dto.createdAt = m.createdAt.toISOString();
  return dto;
}

@Injectable()
export class CommunicationsMessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(communicationId: string, user: AuthenticatedUser): Promise<CommunicationMessageDto[]> {
    await this.assertAccess(communicationId, user);
    const records = (await this.prisma.client.communicationMessage.findMany({
      where: { communicationId },
      orderBy: { createdAt: 'asc' },
      include: { sender: { select: { firstName: true, lastName: true, role: true } } },
    })) as MessageRecord[];
    return records.map(mapMessage);
  }

  async add(
    communicationId: string,
    user: AuthenticatedUser,
    dto: CreateCommunicationMessageDto,
  ): Promise<CommunicationMessageDto> {
    await this.assertAccess(communicationId, user);
    const body = dto.body.trim();
    if (body.length === 0) {
      throw new ForbiddenException('EMPTY_BODY');
    }
    const created = (await this.prisma.client.communicationMessage.create({
      data: {
        communicationId,
        senderId: user.id,
        body,
        attachmentIds: dto.attachmentIds ?? [],
      },
      include: { sender: { select: { firstName: true, lastName: true, role: true } } },
    })) as MessageRecord;
    return mapMessage(created);
  }

  private async assertAccess(communicationId: string, user: AuthenticatedUser): Promise<void> {
    const comm = await this.prisma.client.communication.findUnique({
      where: { id: communicationId },
      include: { building: { select: { studioId: true } }, recipients: { select: { condominoId: true } } },
    });
    if (!comm) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (user.role === 'admin' || user.role === 'staff') {
      if (user.studioId && comm.building.studioId === user.studioId) {
        return;
      }
      throw new ForbiddenException('FORBIDDEN');
    }
    if (user.role === 'condomino') {
      const condomino = await resolveOwnCondomino(this.prisma, user);
      if (!condomino) {
        throw new ForbiddenException('FORBIDDEN');
      }
      const isRecipient = comm.recipients.some((r) => r.condominoId === condomino.id);
      if (!isRecipient) {
        throw new ForbiddenException('FORBIDDEN');
      }
      return;
    }
    throw new ForbiddenException('FORBIDDEN');
  }
}
