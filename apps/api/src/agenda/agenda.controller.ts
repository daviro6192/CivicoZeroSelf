import { Controller, Req, Query } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, AgendaItemResponseDto, ListAgendaQueryDto, PaginatedResponseDto } from '@civicozero/shared';
import { AgendaService } from './agenda.service';
import { AuthenticatedUser } from '../auth/types';

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@Controller('agenda')
export class AgendaController {
  constructor(private readonly agendaService: AgendaService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list aggregated agenda items from multiple modules',
    roles: ['admin', 'staff', 'condomino'],
    response: AgendaItemResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListAgendaQueryDto,
  ): Promise<PaginatedResponseDto<AgendaItemResponseDto>> {
    return this.agendaService.list(getUser(req), query);
  }
}
