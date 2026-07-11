import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { TicketMessageAttachmentDto, UploadDocumentDto, UploadTicketAttachmentDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentsService } from '../documents/documents.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';

interface UploadFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

interface AttachmentRecord {
  id: string;
  ticketMessageId: string;
  documentId: string;
  addedAt: Date;
  document: { name: string; type: string; size: number };
}

const ATTACHMENT_INCLUDE = {
  document: { select: { name: true, type: true, size: true } },
} as const;

function mapAttachment(record: AttachmentRecord): TicketMessageAttachmentDto {
  const dto = new TicketMessageAttachmentDto();
  dto.id = record.id;
  dto.documentId = record.documentId;
  dto.name = record.document.name;
  dto.mimeType = record.document.type;
  dto.size = record.document.size;
  dto.addedAt = record.addedAt.toISOString();
  return dto;
}

interface TicketContext {
  ticketId: string;
  buildingId: string;
  condominoId: string;
  building: { studioId: string };
}

@Injectable()
export class TicketsAttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentsService: DocumentsService,
  ) {}

  private async resolveTicketByMessage(messageId: string, user: AuthenticatedUser): Promise<TicketContext> {
    const message = await this.prisma.client.ticketMessage.findUnique({
      where: { id: messageId },
      select: {
        ticket: {
          select: {
            id: true,
            buildingId: true,
            condominoId: true,
            building: { select: { studioId: true } },
          },
        },
      },
    });
    if (!message?.ticket) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    await this.assertTicketAccess(message.ticket, user);
    return {
      ticketId: message.ticket.id,
      buildingId: message.ticket.buildingId,
      condominoId: message.ticket.condominoId,
      building: { studioId: message.ticket.building.studioId },
    };
  }

  private async assertTicketAccess(
    ticket: { condominoId: string; building: { studioId: string } },
    user: AuthenticatedUser,
  ): Promise<void> {
    if (user.role === 'superuser') {
      return;
    }
    if (user.role === 'condomino') {
      const condomino = await resolveOwnCondomino(this.prisma, user);
      if (!condomino || !condomino.isActive || condomino.id !== ticket.condominoId) {
        throw new NotFoundException('RESOURCE_NOT_FOUND');
      }
      return;
    }
    if (!user.studioId || ticket.building.studioId !== user.studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  async listForMessage(messageId: string, user: AuthenticatedUser): Promise<TicketMessageAttachmentDto[]> {
    await this.resolveTicketByMessage(messageId, user);
    const records = (await this.prisma.client.ticketMessageAttachment.findMany({
      where: { ticketMessageId: messageId },
      include: ATTACHMENT_INCLUDE,
      orderBy: { addedAt: 'asc' },
    })) as unknown as AttachmentRecord[];
    return records.map(mapAttachment);
  }

  async uploadToMessage(
    messageId: string,
    user: AuthenticatedUser,
    dto: UploadTicketAttachmentDto,
    file: UploadFile | undefined,
  ): Promise<TicketMessageAttachmentDto> {
    const ticket = await this.resolveTicketByMessage(messageId, user);
    if (!file) {
      throw new BadRequestException('FILE_REQUIRED');
    }
    const studioId = ticket.building.studioId;
    const uploadDto: UploadDocumentDto = {
      name: dto.name || file.originalname,
      category: 'ticket',
      buildingId: ticket.buildingId,
      notes: dto.notes,
      tags: dto.tags,
    };
    const document = await this.documentsService.upload(studioId, user.id, uploadDto, file);
    const created = (await this.prisma.client.ticketMessageAttachment.create({
      data: {
        ticketMessageId: messageId,
        documentId: document.id,
        addedById: user.id,
      },
      include: ATTACHMENT_INCLUDE,
    })) as unknown as AttachmentRecord;
    return mapAttachment(created);
  }

  async remove(messageId: string, attachmentId: string, user: AuthenticatedUser): Promise<void> {
    await this.resolveTicketByMessage(messageId, user);
    const attachment = await this.prisma.client.ticketMessageAttachment.findUnique({
      where: { id: attachmentId },
      select: { id: true, ticketMessageId: true, addedById: true },
    });
    if (!attachment || attachment.ticketMessageId !== messageId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (user.role === 'condomino' && attachment.addedById !== user.id) {
      throw new ForbiddenException('NOT_OWN_ATTACHMENT');
    }
    await this.prisma.client.ticketMessageAttachment.delete({ where: { id: attachmentId } });
  }
}
