import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import {
  CreateTicketDto,
  UpdateTicketDto,
  TicketResponseDto,
  TicketMessageDto,
  ListTicketsQueryDto,
  CreateMessageDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { TicketNotifications } from './tickets.notifications';
import { resolveCondominoForCreate } from './tickets.create.helpers';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';
import {
  TicketRecord,
  TICKET_INCLUDE,
  TICKET_MESSAGE_INCLUDE,
  mapMessageToDto,
  mapToResponse,
} from './tickets.mappers';

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly ticketNotifications: TicketNotifications,
  ) {}

  async list(user: AuthenticatedUser, query: ListTicketsQueryDto): Promise<PaginatedResponseDto<TicketResponseDto>> {
    const where = await this.buildListWhere(user, query);
    const [items, total] = await Promise.all([
      this.prisma.client.ticket.findMany({
        where,
        include: TICKET_INCLUDE,
        ...paginateQuery(query),
      }),
      this.prisma.client.ticket.count({ where }),
    ]);
    const data = (items as unknown as TicketRecord[]).map((t) => mapToResponse(t));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<TicketResponseDto>;
  }

  async get(id: string, user: AuthenticatedUser): Promise<TicketResponseDto> {
    const ticket = await this.prisma.client.ticket.findUnique({
      where: { id },
      include: {
        ...TICKET_INCLUDE,
        messages: {
          orderBy: { createdAt: 'asc' },
          include: TICKET_MESSAGE_INCLUDE,
        },
      },
    });
    if (!ticket) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    await this.assertOwnership(ticket as unknown as TicketRecord, user);
    return mapToResponse(ticket as unknown as TicketRecord);
  }

  async create(dto: CreateTicketDto, user: AuthenticatedUser): Promise<TicketResponseDto> {
    const condomino = await resolveCondominoForCreate(this.prisma, dto, user);
    const ticket = await this.prisma.client.ticket.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        priority: dto.priority ?? 'media',
        buildingId: dto.buildingId,
        condominoId: condomino.id,
        messages: {
          create: {
            senderId: user.id,
            body: dto.description,
          },
        },
      },
      include: TICKET_INCLUDE,
    });
    await this.ticketNotifications.notifyTicketCreated(
      ticket,
      ticket.building.studioId,
      `${condomino.firstName} ${condomino.lastName}`,
    );
    return mapToResponse(ticket as unknown as TicketRecord);
  }

  async getFirstMessageId(ticketId: string, user: AuthenticatedUser): Promise<string> {
    const ticket = await this.prisma.client.ticket.findUnique({
      where: { id: ticketId },
      include: TICKET_INCLUDE,
    });
    if (!ticket) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    await this.assertOwnership(ticket as unknown as TicketRecord, user);
    const first = await this.prisma.client.ticketMessage.findFirst({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    if (!first) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return first.id;
  }

  async addMessage(ticketId: string, user: AuthenticatedUser, dto: CreateMessageDto): Promise<TicketMessageDto> {
    const ticket = await this.prisma.client.ticket.findUnique({
      where: { id: ticketId },
      include: { building: { select: { studioId: true } } },
    });
    if (!ticket) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    await this.assertOwnership(ticket as unknown as TicketRecord, user);

    const msg = await this.prisma.client.ticketMessage.create({
      data: { ticketId, senderId: user.id, body: dto.body },
      include: TICKET_MESSAGE_INCLUDE,
    });

    await this.ticketNotifications.notifyNewMessage(
      ticket,
      ticket.building.studioId,
      user.role,
      `${msg.sender.firstName} ${msg.sender.lastName}`,
    );

    return mapMessageToDto(msg as unknown as Parameters<typeof mapMessageToDto>[0]);
  }

  async updateTicket(
    ticketId: string,
    studioId: string,
    dto: UpdateTicketDto,
    actorUserId: string,
  ): Promise<TicketResponseDto> {
    const ticket = await this.findAndVerifyOwnership(ticketId, studioId);
    const oldStatus = ticket.status;
    const oldSupplierId = ticket.assignedSupplierId;

    const updated = await this.prisma.client.ticket.update({
      where: { id: ticketId },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.assignedToId !== undefined && { assignedToId: dto.assignedToId }),
        ...(dto.assignedSupplierId !== undefined && { assignedSupplierId: dto.assignedSupplierId }),
      },
      include: TICKET_INCLUDE,
    });

    if (dto.status && dto.status !== oldStatus) {
      await this.notifyStatusChange(ticket, dto.status, actorUserId);
      await this.ticketNotifications.notifyStatusChange(ticket, studioId, dto.status, actorUserId);
    }

    if (dto.assignedSupplierId !== undefined && dto.assignedSupplierId !== oldSupplierId && dto.assignedSupplierId) {
      await this.ticketNotifications.notifySupplierAssignment(
        updated as unknown as TicketRecord,
        studioId,
        dto.assignedSupplierId,
      );
    }

    return mapToResponse(updated as unknown as TicketRecord);
  }

  async assignTicket(ticketId: string, studioId: string, staffId: string): Promise<TicketResponseDto> {
    const ticket = await this.findAndVerifyOwnership(ticketId, studioId);
    const updated = await this.prisma.client.ticket.update({
      where: { id: ticket.id },
      data: { assignedToId: staffId },
      include: TICKET_INCLUDE,
    });
    await this.ticketNotifications.notifyAssignment(ticket, studioId, staffId);
    return mapToResponse(updated as unknown as TicketRecord);
  }

  private async findAndVerifyOwnership(ticketId: string, studioId: string): Promise<TicketRecord> {
    const ticket = await this.prisma.client.ticket.findUnique({
      where: { id: ticketId },
      include: TICKET_INCLUDE,
    });
    if (!ticket) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (ticket.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return ticket as unknown as TicketRecord;
  }

  private async notifyStatusChange(ticket: TicketRecord, newStatus: string, actorUserId: string): Promise<void> {
    const condomino = await this.prisma.client.condomino.findUnique({
      where: { id: ticket.condominoId },
      select: { userId: true },
    });
    if (!condomino || condomino.userId === actorUserId) {
      return;
    }
    await this.notifications.create(condomino.userId, {
      type: 'ticket',
      title: 'Aggiornamento segnalazione',
      body: `La segnalazione "${ticket.title}" e stata aggiornata a ${newStatus}`,
      link: `/connect/segnalazioni/${ticket.id}`,
    });
  }

  private async assertOwnership(ticket: TicketRecord, user: AuthenticatedUser): Promise<void> {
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
    if (!user.studioId || ticket.building?.studioId !== user.studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private applyQueryFilters(where: Record<string, unknown>, query: ListTicketsQueryDto): void {
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    if (query.condominoId) {
      where.condominoId = query.condominoId;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.priority) {
      where.priority = query.priority;
    }
    if (query.category) {
      where.category = query.category;
    }
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }
  }

  private async buildListWhere(user: AuthenticatedUser, query: ListTicketsQueryDto): Promise<Record<string, unknown>> {
    const where: Record<string, unknown> = {};
    if (user.role === 'condomino') {
      const condomino = await resolveOwnCondomino(this.prisma, user);
      if (!condomino || !condomino.isActive) {
        where.condominoId = '00000000-0000-0000-0000-000000000000';
      } else {
        where.condominoId = condomino.id;
      }
    } else if (user.role !== 'superuser') {
      if (!user.studioId) {
        throw new ForbiddenException('NO_STUDIO');
      }
      where.building = { studioId: user.studioId };
    }
    this.applyQueryFilters(where, query);
    return where;
  }
}
