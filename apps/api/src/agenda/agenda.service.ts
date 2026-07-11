import { Injectable, ForbiddenException } from '@nestjs/common';
import {
  AgendaItemResponseDto,
  ListAgendaQueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';

interface AgendaItemRecord {
  id: string;
  title: string;
  type: AgendaItemResponseDto['type'];
  priority: AgendaItemResponseDto['priority'];
  dueDate: Date;
  status: AgendaItemResponseDto['status'];
  module: string;
  linkedId: string | null;
  buildingId: string | null;
  buildingName: string | null;
  studioId: string | null;
  condominoId: string | null;
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function mapToResponse(item: AgendaItemRecord): AgendaItemResponseDto {
  const dto = new AgendaItemResponseDto();
  dto.id = item.id;
  dto.title = item.title;
  dto.type = item.type;
  dto.priority = item.priority;
  dto.dueDate = toIsoDate(item.dueDate);
  dto.status = item.status;
  dto.module = item.module;
  if (item.linkedId) {
    dto.linkedId = item.linkedId;
  }
  if (item.buildingId) {
    dto.buildingId = item.buildingId;
  }
  if (item.buildingName) {
    dto.buildingName = item.buildingName;
  }
  return dto;
}

interface TicketLastMessage {
  ticketId: string;
  createdAt: Date;
  senderRole: string;
}

function diffInDays(a: Date, b: Date): number {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

@Injectable()
export class AgendaService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthenticatedUser, query: ListAgendaQueryDto): Promise<PaginatedResponseDto<AgendaItemResponseDto>> {
    const where = await this.buildListWhere(user, query);
    const [items, total] = await Promise.all([
      this.prisma.client.agendaItem.findMany({
        where,
        ...paginateQuery(query),
        orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
      }),
      this.prisma.client.agendaItem.count({ where }),
    ]);
    const data = (items as unknown as AgendaItemRecord[]).map((i) => mapToResponse(i));
    await this.annotateAwaitingAdminResponse(data, user.studioId ?? null);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<AgendaItemResponseDto>;
  }

  private async annotateAwaitingAdminResponse(items: AgendaItemResponseDto[], studioId: string | null): Promise<void> {
    const ticketIds = items
      .filter((i) => i.type === 'ticket' && i.linkedId)
      .map((i) => i.linkedId)
      .filter((id): id is string => Boolean(id));
    if (ticketIds.length === 0) {
      return;
    }
    const timeoutDays = await this.resolveTicketTimeoutDays(studioId);
    const lastMessages = await this.loadLastTicketMessages(ticketIds);
    const now = new Date();
    for (const item of items) {
      if (item.type !== 'ticket' || !item.linkedId) {
        continue;
      }
      const last = lastMessages.get(item.linkedId);
      const awaiting = this.isAwaitingAdmin(last, now, timeoutDays);
      if (awaiting) {
        item.awaitingAdminResponse = true;
        item.priority = 'alta';
      }
    }
  }

  private async resolveTicketTimeoutDays(studioId: string | null): Promise<number> {
    if (!studioId) {
      return 2;
    }
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      select: { ticketResponseTimeoutDays: true },
    });
    return studio?.ticketResponseTimeoutDays ?? 2;
  }

  private async loadLastTicketMessages(ticketIds: string[]): Promise<Map<string, TicketLastMessage>> {
    const map = new Map<string, TicketLastMessage>();
    const messages = await this.prisma.client.ticketMessage.findMany({
      where: { ticketId: { in: ticketIds } },
      select: { ticketId: true, createdAt: true, sender: { select: { role: true } } },
      orderBy: { createdAt: 'desc' },
    });
    for (const m of messages) {
      if (!map.has(m.ticketId)) {
        map.set(m.ticketId, { ticketId: m.ticketId, createdAt: m.createdAt, senderRole: m.sender.role });
      }
    }
    return map;
  }

  private isAwaitingAdmin(last: TicketLastMessage | undefined, now: Date, timeoutDays: number): boolean {
    if (!last) {
      return true;
    }
    if (last.senderRole !== 'condomino') {
      return false;
    }
    return diffInDays(now, last.createdAt) >= timeoutDays;
  }

  private applyQueryFilters(where: Record<string, unknown>, query: ListAgendaQueryDto): void {
    if (query.type) {
      where.type = query.type;
    }
    if (query.priority) {
      where.priority = query.priority;
    }
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    if (query.dateFrom || query.dateTo) {
      const range: Record<string, Date> = {};
      if (query.dateFrom) {
        range.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        range.lte = new Date(query.dateTo);
      }
      where.dueDate = range;
    }
    if (query.search) {
      where.title = { contains: query.search, mode: 'insensitive' };
    }
  }

  private async buildListWhere(user: AuthenticatedUser, query: ListAgendaQueryDto): Promise<Record<string, unknown>> {
    const where: Record<string, unknown> = {};
    if (user.role === 'condomino') {
      const condomino = await resolveOwnCondomino(this.prisma, user);
      const unitCount = condomino
        ? await this.prisma.client.unitCondomino.count({ where: { condominoId: condomino.id } })
        : 0;
      const hasAccess = condomino?.isActive && unitCount > 0;
      where.condominoId = hasAccess ? condomino.id : '00000000-0000-0000-0000-000000000000';
    } else if (user.role !== 'superuser') {
      if (!user.studioId) {
        throw new ForbiddenException('NO_STUDIO');
      }
      where.studioId = user.studioId;
    }
    this.applyQueryFilters(where, query);
    return where;
  }
}
