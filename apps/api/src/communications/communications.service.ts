import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';
import {
  CreateCommunicationDto,
  UpdateCommunicationDto,
  CommunicationResponseDto,
  ListCommunicationsQueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';
import { TransactionalEmailService, TransactionalEmailAttachment } from '../email/transactional-email.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { renderCommunicationWrapper } from '../email/templates/render';
import { DocumentsService } from '../documents/documents.service';
import { CommunicationRecord, COMMUNICATION_INCLUDE, mapToResponse } from './communications.mappers';

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'p',
    'br',
    'strong',
    'em',
    'u',
    'b',
    'i',
    'ol',
    'ul',
    'li',
    'a',
    'h1',
    'h2',
    'h3',
    'blockquote',
    'code',
    'pre',
    'hr',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer', target: '_blank' }),
  },
};

@Injectable()
export class CommunicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly documents: DocumentsService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  private async loadAttachments(attachmentIds: string[], studioId: string): Promise<TransactionalEmailAttachment[]> {
    const result: TransactionalEmailAttachment[] = [];
    for (const id of attachmentIds) {
      const doc = await this.documents.downloadForStudio(id, studioId);
      result.push({ filename: doc.name, content: doc.buffer, contentType: doc.mimeType });
    }
    return result;
  }

  async create(studioId: string, dto: CreateCommunicationDto): Promise<CommunicationResponseDto> {
    await this.verifyBuildingOwnership(dto.buildingId, studioId);

    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const monthCommunications = await this.prisma.client.communication.count({
      where: { building: { studioId }, createdAt: { gte: monthStart } },
    });
    await this.planFeatures.assertLimit(studioId, 'maxCommunicationsPerMonth', monthCommunications);

    const recipientIds = await this.resolveRecipientIds(dto);

    const communication = await this.prisma.client.communication.create({
      data: {
        subject: dto.subject,
        body: dto.body,
        buildingId: dto.buildingId,
        attachmentIds: dto.attachmentIds ?? [],
        recipients: {
          create: recipientIds.map((condominoId) => ({ condominoId })),
        },
      },
      include: COMMUNICATION_INCLUDE,
    });

    return mapToResponse(communication as unknown as CommunicationRecord);
  }

  async list(
    studioId: string,
    query: ListCommunicationsQueryDto,
  ): Promise<PaginatedResponseDto<CommunicationResponseDto>> {
    const where = this.buildListWhere(studioId, query);

    const [items, total] = await Promise.all([
      this.prisma.client.communication.findMany({
        where,
        include: COMMUNICATION_INCLUDE,
        ...paginateQuery(query),
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.client.communication.count({ where }),
    ]);

    const data = (items as unknown as CommunicationRecord[]).map(mapToResponse);
    return {
      data,
      meta: buildPaginationMeta(total, query),
    } as PaginatedResponseDto<CommunicationResponseDto>;
  }

  async get(id: string, studioId: string): Promise<CommunicationResponseDto> {
    const comm = await this.prisma.client.communication.findUnique({
      where: { id },
      include: COMMUNICATION_INCLUDE,
    });

    if (!comm) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    const record = comm as unknown as CommunicationRecord;
    if (record.building?.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    return mapToResponse(record);
  }

  async update(id: string, studioId: string, dto: UpdateCommunicationDto): Promise<CommunicationResponseDto> {
    const comm = await this.get(id, studioId);
    if (comm.status !== 'draft') {
      throw new BadRequestException('COMMUNICATION_NOT_DRAFT');
    }
    if (dto.recipientIds || dto.sendToAll) {
      await this.prisma.client.communicationRecipient.deleteMany({ where: { communicationId: id } });
      const createDto = Object.assign({}, dto, { buildingId: comm.buildingId }) as CreateCommunicationDto;
      const recipientIds = await this.resolveRecipientIds(createDto);
      for (const condominoId of recipientIds) {
        await this.prisma.client.communicationRecipient.create({ data: { communicationId: id, condominoId } });
      }
    }
    const updated = await this.prisma.client.communication.update({
      where: { id },
      data: {
        ...(dto.subject !== undefined && { subject: dto.subject }),
        ...(dto.body !== undefined && { body: dto.body }),
        ...(dto.attachmentIds !== undefined && { attachmentIds: dto.attachmentIds }),
      },
      include: COMMUNICATION_INCLUDE,
    });
    return mapToResponse(updated as unknown as CommunicationRecord);
  }

  async remove(id: string, studioId: string): Promise<void> {
    const comm = await this.get(id, studioId);
    if (comm.status !== 'draft') {
      throw new BadRequestException('COMMUNICATION_NOT_DRAFT');
    }
    await this.prisma.client.communication.delete({ where: { id } });
  }

  async approve(id: string, studioId: string): Promise<CommunicationResponseDto> {
    const comm = await this.get(id, studioId);
    if (comm.status !== 'draft') {
      throw new BadRequestException('COMMUNICATION_NOT_DRAFT');
    }
    const updated = await this.prisma.client.communication.update({
      where: { id },
      data: { status: 'approved' },
      include: COMMUNICATION_INCLUDE,
    });
    return mapToResponse(updated as unknown as CommunicationRecord);
  }

  async sendApproved(id: string, studioId: string): Promise<CommunicationResponseDto> {
    const comm = await this.get(id, studioId);
    if (comm.status !== 'approved') {
      throw new BadRequestException('COMMUNICATION_NOT_APPROVED');
    }
    return this.queueAndSend(id);
  }

  async cancel(id: string, studioId: string): Promise<CommunicationResponseDto> {
    const comm = await this.get(id, studioId);
    if (comm.status !== 'draft' && comm.status !== 'approved') {
      throw new BadRequestException('COMMUNICATION_CANNOT_CANCEL');
    }
    const updated = await this.prisma.client.communication.update({
      where: { id },
      data: { status: 'cancelled' },
      include: COMMUNICATION_INCLUDE,
    });
    return mapToResponse(updated as unknown as CommunicationRecord);
  }

  private async queueAndSend(id: string): Promise<CommunicationResponseDto> {
    const full = await this.prisma.client.communication.findUnique({
      where: { id },
      include: COMMUNICATION_INCLUDE,
    });

    const record = full as unknown as CommunicationRecord;

    await this.prisma.client.communication.update({
      where: { id },
      data: { status: 'queued' },
    });

    const studioId = record.building?.studioId;
    const attachments =
      record.attachmentIds.length > 0 && studioId
        ? await this.loadAttachments(record.attachmentIds, studioId)
        : undefined;

    try {
      for (const r of record.recipients ?? []) {
        await this.transactionalEmail.send({
          to: r.condomino.user.email,
          userId: r.condomino.user.id,
          notificationType: 'communication',
          studioId,
          subject: record.subject,
          templateSlug: 'communication',
          render: ({ studioInfo, unsubscribeUrl }) =>
            renderCommunicationWrapper({
              subject: record.subject,
              bodyHtml: sanitizeHtml(record.body, SANITIZE_OPTIONS),
              buildingName: record.building?.name,
              unsubscribeUrl,
              studioInfo,
            }),
          attachments,
        });

        await this.prisma.client.communicationRecipient.update({
          where: { id: r.id },
          data: { status: 'sent' },
        });
      }
    } catch (err) {
      await this.prisma.client.communication.update({
        where: { id },
        data: { status: 'draft' },
      });
      throw err;
    }

    const updated = await this.prisma.client.communication.update({
      where: { id },
      data: { status: 'sent', sentDate: new Date() },
      include: COMMUNICATION_INCLUDE,
    });

    return mapToResponse(updated as unknown as CommunicationRecord);
  }

  async listForCondomino(
    user: AuthenticatedUser,
    query: ListCommunicationsQueryDto,
  ): Promise<PaginatedResponseDto<CommunicationResponseDto>> {
    const condomino = await resolveOwnCondomino(this.prisma, user);
    if (!condomino) {
      return { data: [], meta: buildPaginationMeta(0, query) } as PaginatedResponseDto<CommunicationResponseDto>;
    }

    const where = this.buildCondominiWhere(condomino.id, query);
    const [items, total] = await Promise.all([
      this.prisma.client.communication.findMany({
        where,
        include: COMMUNICATION_INCLUDE,
        ...paginateQuery(query),
        orderBy: { sentDate: 'desc' },
      }),
      this.prisma.client.communication.count({ where }),
    ]);

    const data = (items as unknown as CommunicationRecord[]).map(mapToResponse);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<CommunicationResponseDto>;
  }

  private buildCondominiWhere(condominoId: string, query: ListCommunicationsQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = {
      status: 'sent',
      recipients: { some: { condominoId } },
    };
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    return where;
  }

  private buildListWhere(studioId: string, query: ListCommunicationsQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = {
      building: { studioId },
    };
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.search) {
      where.subject = { contains: query.search, mode: 'insensitive' };
    }
    return where;
  }

  private async verifyBuildingOwnership(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
    });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private async resolveRecipientIds(dto: CreateCommunicationDto): Promise<string[]> {
    if (dto.sendToAll) {
      const condomini = await this.prisma.client.condomino.findMany({
        where: { buildingId: dto.buildingId, isActive: true },
        select: { id: true },
      });
      return condomini.map((c: { id: string }) => c.id);
    }

    return dto.recipientIds ?? [];
  }
}
