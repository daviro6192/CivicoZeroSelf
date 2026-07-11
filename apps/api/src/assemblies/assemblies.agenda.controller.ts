import { Controller, Req, Param, Body } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  AssemblyAgendaItemResponseDto,
  CreateAgendaItemDto,
  UpdateAgendaItemDto,
  SuggestedAgendaItemDto,
} from '@civicozero/shared';
import { AssembliesAgendaService } from './assemblies.agenda.service';
import { AssembliesService } from './assemblies.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@PlanFeature('moduleAssemblies')
@Controller('assemblies')
export class AssembliesAgendaController {
  constructor(
    private readonly agendaService: AssembliesAgendaService,
    private readonly assembliesService: AssembliesService,
  ) {}

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/agenda-items',
    summary: 'add agenda item to assembly',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: CreateAgendaItemDto,
    response: AssemblyAgendaItemResponseDto,
    errors: [404, 409],
  })
  async create(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: CreateAgendaItemDto,
  ): Promise<AssemblyAgendaItemResponseDto> {
    return this.agendaService.create(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':assemblyId/agenda-items/:itemId',
    summary: 'update agenda item',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      itemId: { type: 'uuid', description: 'agenda item id' },
    },
    request: UpdateAgendaItemDto,
    response: AssemblyAgendaItemResponseDto,
    errors: [404, 409],
  })
  async update(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateAgendaItemDto,
  ): Promise<AssemblyAgendaItemResponseDto> {
    return this.agendaService.update(assemblyId, itemId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':assemblyId/agenda-items/:itemId',
    summary: 'remove agenda item from assembly',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      itemId: { type: 'uuid', description: 'agenda item id' },
    },
    errors: [404, 409],
  })
  async remove(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('itemId') itemId: string,
  ): Promise<void> {
    return this.agendaService.remove(assemblyId, itemId, getUser(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: ':assemblyId/agenda-items/suggest',
    summary: 'get suggested agenda items for assembly type',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    responseItem: SuggestedAgendaItemDto,
  })
  async suggest(@Req() req: Request, @Param('assemblyId') assemblyId: string): Promise<SuggestedAgendaItemDto[]> {
    const assembly = await this.assembliesService.get(assemblyId, getUser(req));
    return this.agendaService.suggest(assembly.type);
  }
}
