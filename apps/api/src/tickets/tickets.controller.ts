import { Controller, Req, Param, Query, Body } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateTicketDto,
  UpdateTicketDto,
  CreateMessageDto,
  TicketResponseDto,
  TicketMessageDto,
  ListTicketsQueryDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { TicketsService } from './tickets.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@PlanFeature('moduleTicketing')
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list tickets with filters',
    roles: ['admin', 'staff', 'condomino'],
    response: TicketResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListTicketsQueryDto,
  ): Promise<PaginatedResponseDto<TicketResponseDto>> {
    return this.ticketsService.list(getUser(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new ticket (condomino self-service or admin on behalf of)',
    roles: ['admin', 'staff', 'condomino'],
    request: CreateTicketDto,
    response: TicketResponseDto,
    errors: [400, 403],
  })
  async create(@Req() req: Request, @Body() dto: CreateTicketDto): Promise<TicketResponseDto> {
    return this.ticketsService.create(dto, getUser(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: ':ticketId',
    summary: 'get ticket detail with messages',
    roles: ['admin', 'staff', 'condomino'],
    params: { ticketId: { type: 'uuid', description: 'ticket id' } },
    response: TicketResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('ticketId') ticketId: string): Promise<TicketResponseDto> {
    return this.ticketsService.get(ticketId, getUser(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':ticketId',
    summary: 'update ticket status, priority or assignment',
    roles: ['admin', 'staff'],
    params: { ticketId: { type: 'uuid', description: 'ticket id' } },
    request: UpdateTicketDto,
    response: TicketResponseDto,
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('ticketId') ticketId: string,
    @Body() dto: UpdateTicketDto,
  ): Promise<TicketResponseDto> {
    const user = getUser(req);
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.ticketsService.updateTicket(ticketId, user.studioId, dto, user.id);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':ticketId/messages',
    summary: 'add message to ticket',
    roles: ['admin', 'staff', 'condomino'],
    params: { ticketId: { type: 'uuid', description: 'ticket id' } },
    request: CreateMessageDto,
    response: TicketMessageDto,
    errors: [404],
  })
  async addMessage(
    @Req() req: Request,
    @Param('ticketId') ticketId: string,
    @Body() dto: CreateMessageDto,
  ): Promise<TicketMessageDto> {
    return this.ticketsService.addMessage(ticketId, getUser(req), dto);
  }
}
